import secrets
from datetime import datetime, timedelta, time
from zoneinfo import ZoneInfo
from django.http import HttpResponse
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import views, status, permissions
from rest_framework.response import Response

from coach.models import CoachReport
from .models import CalendarConnection, OAuthState, ScheduledBlock
from .serializers import CalendarConnectionSerializer, ScheduledBlockSerializer
from .scheduler import analyze_productivity_dna, generate_smart_weekly_schedule
from .ics_utils import export_blocks_to_ics, parse_ics_events
from .providers import get_calendar_provider, CalendarProviderError
from .sync_service import sync_connection_events, ensure_valid_access_token


class ScheduledBlockListCreateView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        from accounts.profile_context import resolve_active_student_profile, scope_queryset_to_profile
        active_sp = resolve_active_student_profile(request)
        qs = ScheduledBlock.objects.filter(user=request.user).select_related('subject', 'task')
        qs = scope_queryset_to_profile(qs, active_sp)
        start_from = request.query_params.get('from')
        end_to = request.query_params.get('to')
        if start_from:
            qs = qs.filter(start_at__date__gte=start_from)
        if end_to:
            qs = qs.filter(start_at__date__lte=end_to)

        dna = analyze_productivity_dna(request.user)
        return Response({
            'blocks': ScheduledBlockSerializer(qs, many=True).data,
            'productivity_dna': dna,
        })

    def post(self, request):
        serializer = ScheduledBlockSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        block = serializer.save()
        return Response(ScheduledBlockSerializer(block).data, status=status.HTTP_201_CREATED)


class ScheduledBlockDetailView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        block = get_object_or_404(ScheduledBlock, pk=pk, user=request.user)
        return Response(ScheduledBlockSerializer(block).data)

    def patch(self, request, pk):
        block = get_object_or_404(ScheduledBlock, pk=pk, user=request.user)
        serializer = ScheduledBlockSerializer(block, data=request.data, partial=True, context={'request': request})
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()
        return Response(ScheduledBlockSerializer(updated).data)

    def delete(self, request, pk):
        block = get_object_or_404(ScheduledBlock, pk=pk, user=request.user)
        # If synced to external calendar, mark cancelled and best-effort delete remotely first
        if block.external_event_id and block.external_provider:
            conn = CalendarConnection.objects.filter(
                user=request.user, provider=block.external_provider, status='connected'
            ).first()
            if conn:
                try:
                    provider = get_calendar_provider(conn.provider)
                    token = ensure_valid_access_token(conn, provider=provider)
                    provider.delete_event(token, block.external_event_id)
                except CalendarProviderError:
                    pass
        block.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class GenerateSmartScheduleView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        start_date = request.data.get('start_date')
        auto_confirm = bool(request.data.get('auto_confirm', False))
        result = generate_smart_weekly_schedule(
            request.user,
            start_date=start_date,
            auto_confirm=auto_confirm,
        )
        return Response({
            'created_count': result['created_count'],
            'productivity_dna': result['dna'],
            'blocks': ScheduledBlockSerializer(result['blocks'], many=True).data,
        }, status=status.HTTP_201_CREATED)


class ApproveScheduleBlocksView(views.APIView):
    """
    Approves proposed ScheduledBlocks (e.g., from AI Smart Schedule or Coach Weekly Plan)
    so they become confirmed and eligible for external calendar sync.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        block_ids = request.data.get('block_ids', [])
        if not isinstance(block_ids, list) or not block_ids:
            return Response({'detail': 'block_ids list is required.'}, status=status.HTTP_400_BAD_REQUEST)

        updated = ScheduledBlock.objects.filter(
            user=request.user, id__in=block_ids, status='proposed'
        ).update(status='confirmed', updated_at=timezone.now())

        return Response({'approved_count': updated})


class ImportCoachPlanToScheduleView(views.APIView):
    """
    Converts slots from an existing AI Coach WeeklyPlan report into proposed ScheduledBlocks
    for user review & approval before syncing to external calendars.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        report_id = request.data.get('report_id')
        qs = CoachReport.objects.filter(user=request.user, kind='weekly_plan')
        report = qs.filter(id=report_id).first() if report_id else qs.order_by('-created_at').first()
        if not report or not isinstance(report.output, dict):
            return Response({'detail': 'No AI Coach Weekly Plan found.'}, status=status.HTTP_404_NOT_FOUND)

        tz_name = getattr(getattr(request.user, 'profile', None), 'timezone', 'Asia/Dhaka') or 'Asia/Dhaka'
        try:
            tz = ZoneInfo(tz_name)
        except Exception:
            tz_name = 'UTC'
            tz = ZoneInfo('UTC')

        today = timezone.localdate()
        days = report.output.get('days', []) or []
        created = []

        for idx, day_obj in enumerate(days[:7]):
            target_date = today + timedelta(days=idx)
            slots = day_obj.get('slots') or day_obj.get('blocks') or []
            for s_idx, slot in enumerate(slots):
                if not isinstance(slot, dict):
                    continue
                window = str(slot.get('window') or slot.get('time') or '09:00')
                try:
                    hh, mm = [int(x) for x in window.split('-')[0].strip().split(':')[:2]]
                except Exception:
                    hh, mm = (9 + s_idx * 2) % 22, 0
                mins = max(20, min(180, int(slot.get('minutes') or 45)))
                start_dt = datetime.combine(target_date, time(hh, mm), tzinfo=tz)
                end_dt = start_dt + timedelta(minutes=mins)
                title = f"{slot.get('subject', 'Study Session')}: {slot.get('intent', 'Focus Block')}"[:200]

                # Avoid duplicate identical block
                if ScheduledBlock.objects.filter(user=request.user, start_at=start_dt, title=title).exists():
                    continue

                blk = ScheduledBlock.objects.create(
                    user=request.user,
                    title=title,
                    start_at=start_dt,
                    end_at=end_dt,
                    timezone_name=tz_name,
                    source='coach_weekly_plan',
                    status='proposed',
                    ai_reason=f"From AI Coach Weekly Plan ({day_obj.get('day_name', '')} {window})",
                )
                created.append(blk)

        return Response({
            'created_count': len(created),
            'blocks': ScheduledBlockSerializer(created, many=True).data,
        }, status=status.HTTP_201_CREATED)


class ExportICSView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        blocks = ScheduledBlock.objects.filter(user=request.user).exclude(status='cancelled')
        ics_content = export_blocks_to_ics(blocks)
        resp = HttpResponse(ics_content, content_type='text/calendar; charset=utf-8')
        resp['Content-Disposition'] = 'attachment; filename="focusmate_schedule.ics"'
        return resp


class ImportICSView(views.APIView):
    """
    Imports standard .ics calendar text as 'ics_import' ScheduledBlocks (distinct from live provider sync).
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        ics_text = request.data.get('ics_content', '')
        if not ics_text and 'file' in request.FILES:
            ics_text = request.FILES['file'].read().decode('utf-8', errors='ignore')

        try:
            events = parse_ics_events(ics_text)
        except ValueError as exc:
            return Response({'detail': str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        imported = []
        skipped_duplicates = 0
        for ev in events:
            uid = ev.get('uid', '')
            if uid and ScheduledBlock.objects.filter(user=request.user, external_provider='ics', external_event_id=uid).exists():
                skipped_duplicates += 1
                continue
            blk = ScheduledBlock.objects.create(
                user=request.user,
                title=ev['summary'],
                description=ev.get('description', ''),
                start_at=ev['start_at'],
                end_at=ev['end_at'],
                source='ics_import',
                status='confirmed',
                external_provider='ics',
                external_event_id=uid,
                sync_status='not_synced',
            )
            imported.append(blk)

        return Response({
            'imported_count': len(imported),
            'skipped_duplicates': skipped_duplicates,
            'blocks': ScheduledBlockSerializer(imported, many=True).data,
        }, status=status.HTTP_201_CREATED)


class CalendarConnectionsListView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        conns = CalendarConnection.objects.filter(user=request.user)
        return Response(CalendarConnectionSerializer(conns, many=True).data)


class CalendarOAuthAuthorizeView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, provider_name):
        redirect_uri = request.query_params.get('redirect_uri') or request.build_absolute_uri(
            f'/api/v1/calendar/oauth/{provider_name}/callback/'
        )
        try:
            provider = get_calendar_provider(provider_name)
            state_token = secrets.token_urlsafe(32)
            OAuthState.objects.create(
                state=state_token,
                user=request.user,
                provider=provider_name,
                redirect_uri=redirect_uri,
                expires_at=timezone.now() + timedelta(minutes=15),
            )
            auth_url = provider.get_authorize_url(state_token, redirect_uri)
            return Response({'authorize_url': auth_url, 'state': state_token})
        except CalendarProviderError as exc:
            return Response({'detail': exc.message}, status=exc.status_code)


class CalendarOAuthCallbackView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, provider_name):
        state_val = request.query_params.get('state', '')
        code = request.query_params.get('code', '')
        if not state_val or not code:
            return Response({'detail': 'Missing OAuth state or code.'}, status=status.HTTP_400_BAD_REQUEST)

        oauth_state = OAuthState.objects.filter(
            state=state_val, user=request.user, provider=provider_name
        ).first()
        if not oauth_state or not oauth_state.is_valid():
            return Response({'detail': 'Invalid or expired OAuth state.'}, status=status.HTTP_400_BAD_REQUEST)

        oauth_state.used_at = timezone.now()
        oauth_state.save(update_fields=['used_at'])

        try:
            provider = get_calendar_provider(provider_name)
            token_data = provider.exchange_code(code, oauth_state.redirect_uri)
            conn, _ = CalendarConnection.objects.get_or_create(
                user=request.user,
                provider=provider_name,
            )
            conn.set_tokens(
                access_token=token_data['access_token'],
                refresh_token=token_data.get('refresh_token'),
                expires_in_seconds=token_data.get('expires_in', 3600),
            )
            conn.scopes = token_data.get('scopes', '')
            conn.account_email = token_data.get('account_email', '')
            conn.save()
            return Response(CalendarConnectionSerializer(conn).data)
        except CalendarProviderError as exc:
            return Response({'detail': exc.message}, status=exc.status_code)


class CalendarDisconnectView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, provider_name):
        conn = get_object_or_404(CalendarConnection, user=request.user, provider=provider_name)
        try:
            provider = get_calendar_provider(provider_name)
            provider.revoke_token(conn.get_access_token() or conn.get_refresh_token())
        except CalendarProviderError:
            pass
        conn.encrypted_access_token = ''
        conn.encrypted_refresh_token = ''
        conn.status = 'disconnected'
        conn.last_sync_error = ''
        conn.save()
        return Response({'detail': f'{provider_name} calendar disconnected.'})


class CalendarSyncView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, provider_name):
        conn = get_object_or_404(CalendarConnection, user=request.user, provider=provider_name)
        if conn.status == 'disconnected':
            return Response({'detail': 'Calendar account is disconnected.'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            result = sync_connection_events(conn)
            return Response(result)
        except CalendarProviderError as exc:
            return Response({'detail': exc.message}, status=exc.status_code)
