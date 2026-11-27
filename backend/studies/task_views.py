from datetime import timedelta
from django.db.models import Q, Case, When, IntegerField, F
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import views, status, permissions
from rest_framework.response import Response

from .models import StudyTask, Subtask, TaskChecklistItem
from .task_serializers import (
    StudyTaskSerializer,
    SubtaskSerializer,
    TaskChecklistItemSerializer,
    is_task_overdue,
)


def compute_task_dashboard_stats(user, active_sp=None):
    """
    Computes dashboard counters and completion statistics for a user's tasks (scoped by active profile).
    """
    from accounts.profile_context import scope_queryset_to_profile
    qs = scope_queryset_to_profile(StudyTask.objects.filter(user=user), active_sp)
    all_tasks = list(qs)
    now = timezone.now()
    today = timezone.localdate()

    total_count = len(all_tasks)
    completed_count = sum(1 for t in all_tasks if t.status == 'completed')
    overdue_count = sum(1 for t in all_tasks if is_task_overdue(t, now=now, today=today))
    today_count = sum(
        1 for t in all_tasks
        if t.status != 'completed' and (
            (t.due_date == today) or (t.deadline and timezone.localtime(t.deadline).date() == today)
        )
    )
    upcoming_count = sum(
        1 for t in all_tasks
        if t.status != 'completed' and (
            (t.due_date and t.due_date > today) or (t.deadline and timezone.localtime(t.deadline).date() > today)
        )
    )
    high_priority_count = sum(
        1 for t in all_tasks
        if t.status != 'completed' and t.priority in ('high', 'urgent')
    )

    completion_rate = round((completed_count / total_count) * 100) if total_count > 0 else 0
    total_estimated_minutes = sum(t.estimated_minutes or 0 for t in all_tasks)
    total_focused_minutes = round(sum(t.actual_focused_seconds or 0 for t in all_tasks) / 60.0, 1)

    return {
        'total_count': total_count,
        'completed_count': completed_count,
        'today_count': today_count,
        'upcoming_count': upcoming_count,
        'overdue_count': overdue_count,
        'high_priority_count': high_priority_count,
        'completion_rate': completion_rate,
        'total_estimated_minutes': total_estimated_minutes,
        'total_focused_minutes': total_focused_minutes,
    }


class StudyTaskListCreateView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        from accounts.profile_context import resolve_active_student_profile, scope_queryset_to_profile
        active_sp = resolve_active_student_profile(request)
        qs = StudyTask.objects.filter(user=request.user).select_related('subject').prefetch_related(
            'subtasks', 'checklist_items', 'sessions'
        )
        qs = scope_queryset_to_profile(qs, active_sp)

        # Filters
        subject_id = request.query_params.get('subject')
        if subject_id:
            qs = qs.filter(subject_id=subject_id)

        priority = request.query_params.get('priority')
        if priority:
            qs = qs.filter(priority=priority)

        task_status = request.query_params.get('status')
        if task_status:
            qs = qs.filter(status=task_status)

        category = request.query_params.get('category')
        if category:
            qs = qs.filter(category=category)

        due_date = request.query_params.get('due_date')
        if due_date:
            qs = qs.filter(due_date=due_date)

        search = request.query_params.get('search', '').strip()
        if search:
            qs = qs.filter(Q(title__icontains=search) | Q(description__icontains=search))

        bucket = request.query_params.get('bucket')
        now = timezone.now()
        today = timezone.localdate()
        if bucket == 'today':
            qs = qs.exclude(status='completed').filter(
                Q(due_date=today) | Q(deadline__date=today)
            )
        elif bucket == 'upcoming':
            qs = qs.exclude(status='completed').filter(
                Q(due_date__gt=today) | Q(deadline__date__gt=today)
            )
        elif bucket == 'overdue':
            qs = qs.exclude(status='completed').filter(
                Q(deadline__lt=now) | (Q(deadline__isnull=True) & Q(due_date__lt=today))
            )
        elif bucket == 'completed':
            qs = qs.filter(status='completed')
        elif bucket == 'high_priority':
            qs = qs.exclude(status='completed').filter(priority__in=['high', 'urgent'])

        # Sorting
        sort_by = request.query_params.get('sort', 'created_at')
        if sort_by == 'priority':
            qs = qs.annotate(
                priority_rank=Case(
                    When(priority='urgent', then=4),
                    When(priority='high', then=3),
                    When(priority='medium', then=2),
                    When(priority='low', then=1),
                    default=0,
                    output_field=IntegerField(),
                )
            ).order_by('-priority_rank', F('due_date').asc(nulls_last=True), '-created_at')
        elif sort_by == 'deadline':
            qs = qs.order_by(F('deadline').asc(nulls_last=True), F('due_date').asc(nulls_last=True), '-created_at')
        else:
            qs = qs.order_by('-created_at')

        serializer = StudyTaskSerializer(qs, many=True, context={'request': request})
        stats = compute_task_dashboard_stats(request.user, active_sp=active_sp)
        return Response({
            'tasks': serializer.data,
            'stats': stats,
        })

    def post(self, request):
        serializer = StudyTaskSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        task = serializer.save()
        return Response(StudyTaskSerializer(task, context={'request': request}).data, status=status.HTTP_201_CREATED)


class StudyTaskDetailView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        task = get_object_or_404(StudyTask, pk=pk, user=request.user)
        return Response(StudyTaskSerializer(task, context={'request': request}).data)

    def patch(self, request, pk):
        task = get_object_or_404(StudyTask, pk=pk, user=request.user)
        serializer = StudyTaskSerializer(task, data=request.data, partial=True, context={'request': request})
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()
        return Response(StudyTaskSerializer(updated, context={'request': request}).data)

    def delete(self, request, pk):
        task = get_object_or_404(StudyTask, pk=pk, user=request.user)
        task.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class SubtaskListCreateView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, task_id):
        task = get_object_or_404(StudyTask, pk=task_id, user=request.user)
        serializer = SubtaskSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        subtask = serializer.save(task=task)
        return Response(SubtaskSerializer(subtask).data, status=status.HTTP_201_CREATED)


class SubtaskDetailView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, task_id, subtask_id):
        subtask = get_object_or_404(Subtask, pk=subtask_id, task_id=task_id, task__user=request.user)
        serializer = SubtaskSerializer(subtask, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()
        return Response(SubtaskSerializer(updated).data)

    def delete(self, request, task_id, subtask_id):
        subtask = get_object_or_404(Subtask, pk=subtask_id, task_id=task_id, task__user=request.user)
        subtask.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ChecklistItemListCreateView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, task_id):
        task = get_object_or_404(StudyTask, pk=task_id, user=request.user)
        serializer = TaskChecklistItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        item = serializer.save(task=task)
        return Response(TaskChecklistItemSerializer(item).data, status=status.HTTP_201_CREATED)


class ChecklistItemDetailView(views.APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, task_id, item_id):
        item = get_object_or_404(TaskChecklistItem, pk=item_id, task_id=task_id, task__user=request.user)
        serializer = TaskChecklistItemSerializer(item, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        updated = serializer.save()
        return Response(TaskChecklistItemSerializer(updated).data)

    def delete(self, request, task_id, item_id):
        item = get_object_or_404(TaskChecklistItem, pk=item_id, task_id=task_id, task__user=request.user)
        item.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class TaskRemindersView(views.APIView):
    """
    Returns upcoming deadline reminders, overdue task alerts, and recently completed notifications
    respecting the user's Profile.settings configuration.
    """
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        settings_dict = getattr(request.user.profile, 'settings', {}) or {}
        reminders_enabled = settings_dict.get('taskRemindersEnabled', True)
        hours_before = int(settings_dict.get('taskReminderHoursBefore', 24) or 24)

        if not reminders_enabled:
            return Response({
                'reminders_enabled': False,
                'hours_before': hours_before,
                'upcoming_deadlines': [],
                'overdue_tasks': [],
                'recently_completed': [],
            })

        now = timezone.now()
        today = timezone.localdate()
        window_end = now + timedelta(hours=hours_before)
        window_end_date = window_end.date()

        tasks = list(StudyTask.objects.filter(user=request.user).select_related('subject'))
        overdue_tasks = []
        upcoming_deadlines = []
        recently_completed = []

        for t in tasks:
            if t.status == 'completed':
                if t.completed_at and (now - t.completed_at) <= timedelta(hours=24):
                    recently_completed.append({
                        'id': str(t.id),
                        'title': t.title,
                        'subject_name': t.subject.name if t.subject else None,
                        'completed_at': t.completed_at,
                    })
                continue

            if is_task_overdue(t, now=now, today=today):
                overdue_tasks.append({
                    'id': str(t.id),
                    'title': t.title,
                    'priority': t.priority,
                    'due_date': t.due_date,
                    'deadline': t.deadline,
                    'subject_name': t.subject.name if t.subject else None,
                })
            elif (t.deadline and now <= t.deadline <= window_end) or (
                not t.deadline and t.due_date and today <= t.due_date <= window_end_date
            ):
                upcoming_deadlines.append({
                    'id': str(t.id),
                    'title': t.title,
                    'priority': t.priority,
                    'due_date': t.due_date,
                    'deadline': t.deadline,
                    'subject_name': t.subject.name if t.subject else None,
                })

        return Response({
            'reminders_enabled': True,
            'hours_before': hours_before,
            'upcoming_deadlines': upcoming_deadlines,
            'overdue_tasks': overdue_tasks,
            'recently_completed': recently_completed,
        })
