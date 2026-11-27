import os
from datetime import timedelta
from unittest.mock import patch, MagicMock
from django.test import TestCase
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework import status

from studies.models import Subject, StudyTask, StudySession
from coach.models import CoachReport
from scheduling.models import CalendarConnection, OAuthState, ScheduledBlock
from scheduling.ics_utils import export_blocks_to_ics, parse_ics_events
from scheduling.sync_service import sync_connection_events
from scheduling.providers.base import CalendarProviderError

User = get_user_model()


class SmartSchedulingAndCalendarTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(email='sched@focusmate.ai', password='Password123!')
        self.other_user = User.objects.create_user(email='other_sched@focusmate.ai', password='Password123!')
        self.subject = Subject.objects.create(user=self.user, name='Mathematics', color='#22d3ee')

        # Create tasks for smart scheduler
        today = timezone.localdate()
        self.task1 = StudyTask.objects.create(
            user=self.user, subject=self.subject, title='Linear Algebra Revision',
            priority='urgent', due_date=today + timedelta(days=1), estimated_minutes=90
        )
        self.task2 = StudyTask.objects.create(
            user=self.user, subject=self.subject, title='Calculus Integrals',
            priority='medium', due_date=today + timedelta(days=3), estimated_minutes=45
        )

    def test_smart_schedule_generation_non_overlapping_and_ai_reasons(self):
        self.client.force_authenticate(user=self.user)
        res = self.client.post('/api/v1/scheduling/generate/', {'auto_confirm': False}, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertGreaterEqual(res.data['created_count'], 2)

        blocks = ScheduledBlock.objects.filter(user=self.user).order_by('start_at')
        for i in range(len(blocks) - 1):
            self.assertLessEqual(blocks[i].end_at, blocks[i + 1].start_at)
        self.assertTrue(all(b.ai_reason for b in blocks))
        self.assertTrue(all(b.status == 'proposed' for b in blocks))

        # Approve proposed blocks
        ids = [str(b.id) for b in blocks]
        app_res = self.client.post('/api/v1/scheduling/approve/', {'block_ids': ids}, format='json')
        self.assertEqual(app_res.status_code, status.HTTP_200_OK)
        self.assertEqual(app_res.data['approved_count'], len(ids))

    def test_manual_edit_reschedule_and_regeneration_preserves_manual_edits(self):
        self.client.force_authenticate(user=self.user)
        gen_res = self.client.post('/api/v1/scheduling/generate/', {}, format='json')
        first_id = gen_res.data['blocks'][0]['id']

        # Manual reschedule sets manually_modified=True
        new_start = (timezone.now() + timedelta(days=2, hours=2)).replace(minute=0, second=0, microsecond=0)
        new_end = new_start + timedelta(minutes=60)
        patch_res = self.client.patch(f'/api/v1/scheduling/blocks/{first_id}/', {
            'start_at': new_start.isoformat(),
            'end_at': new_end.isoformat(),
            'title': 'Custom Edited Block',
        }, format='json')
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertTrue(patch_res.data['manually_modified'])

        # Regenerating schedule preserves the manually modified block
        self.client.post('/api/v1/scheduling/generate/', {}, format='json')
        preserved = ScheduledBlock.objects.get(id=first_id)
        self.assertEqual(preserved.title, 'Custom Edited Block')

    def test_ics_export_and_import_duplicate_prevention(self):
        self.client.force_authenticate(user=self.user)
        now = timezone.now().replace(microsecond=0)
        ScheduledBlock.objects.create(
            user=self.user, title='Exportable Study Block',
            start_at=now + timedelta(hours=2), end_at=now + timedelta(hours=3),
            status='confirmed', ai_reason='Peak focus slot'
        )

        export_res = self.client.get('/api/v1/scheduling/export.ics')
        self.assertEqual(export_res.status_code, status.HTTP_200_OK)
        ics_body = export_res.content.decode('utf-8')
        self.assertIn('BEGIN:VCALENDAR', ics_body)
        self.assertIn('Exportable Study Block', ics_body)

        # Import external .ics with duplicate check
        sample_ics = (
            "BEGIN:VCALENDAR\r\n"
            "VERSION:2.0\r\n"
            "BEGIN:VEVENT\r\n"
            "UID:ext-lecture-101\r\n"
            "DTSTART:20261201T100000Z\r\n"
            "DTEND:20261201T113000Z\r\n"
            "SUMMARY:University Physics Lecture\r\n"
            "END:VEVENT\r\n"
            "END:VCALENDAR\r\n"
        )
        imp1 = self.client.post('/api/v1/scheduling/import-ics/', {'ics_content': sample_ics}, format='json')
        self.assertEqual(imp1.status_code, status.HTTP_201_CREATED)
        self.assertEqual(imp1.data['imported_count'], 1)

        imp2 = self.client.post('/api/v1/scheduling/import-ics/', {'ics_content': sample_ics}, format='json')
        self.assertEqual(imp2.data['imported_count'], 0)
        self.assertEqual(imp2.data['skipped_duplicates'], 1)

    @patch.dict(os.environ, {'GOOGLE_CALENDAR_CLIENT_ID': 'gid', 'GOOGLE_CALENDAR_CLIENT_SECRET': 'gsec'})
    @patch('scheduling.views.get_calendar_provider')
    def test_oauth_state_validation_token_encryption_and_zero_token_leakage(self, mock_get_prov):
        mock_prov = MagicMock()
        mock_prov.get_authorize_url.return_value = 'https://accounts.google.com/o/oauth2/v2/auth?state=abc'
        mock_prov.exchange_code.return_value = {
            'access_token': 'secret-access-token',
            'refresh_token': 'secret-refresh-token',
            'expires_in': 3600,
            'scopes': 'https://www.googleapis.com/auth/calendar.events',
            'account_email': 'student@gmail.com',
        }
        mock_get_prov.return_value = mock_prov

        self.client.force_authenticate(user=self.user)
        auth_res = self.client.get('/api/v1/calendar/oauth/google/authorize/')
        self.assertEqual(auth_res.status_code, status.HTTP_200_OK)
        state = auth_res.data['state']

        # Invalid state rejected
        bad_cb = self.client.get('/api/v1/calendar/oauth/google/callback/?state=wrong&code=123')
        self.assertEqual(bad_cb.status_code, status.HTTP_400_BAD_REQUEST)

        # Valid callback stores encrypted tokens and NEVER leaks them in API response
        good_cb = self.client.get(f'/api/v1/calendar/oauth/google/callback/?state={state}&code=valid_code')
        self.assertEqual(good_cb.status_code, status.HTTP_200_OK)
        self.assertNotIn('access_token', good_cb.data)
        self.assertNotIn('refresh_token', good_cb.data)
        self.assertNotIn('encrypted_access_token', good_cb.data)

        conn = CalendarConnection.objects.get(user=self.user, provider='google')
        self.assertNotEqual(conn.encrypted_refresh_token, 'secret-refresh-token')
        self.assertEqual(conn.get_refresh_token(), 'secret-refresh-token')

    def test_sync_conflict_detection_duplicate_prevention_and_revocation(self):
        conn = CalendarConnection.objects.create(user=self.user, provider='outlook', status='connected')
        conn.set_tokens('acc-1', 'ref-1', expires_in_seconds=3600)
        conn.save()

        now = timezone.now().replace(minute=0, second=0, microsecond=0)
        b1 = ScheduledBlock.objects.create(
            user=self.user, title='Confirmed Study',
            start_at=now + timedelta(hours=4), end_at=now + timedelta(hours=5),
            status='confirmed'
        )
        b_conflict = ScheduledBlock.objects.create(
            user=self.user, title='Overlapping Block',
            start_at=now + timedelta(hours=8), end_at=now + timedelta(hours=9),
            status='confirmed'
        )

        mock_prov = MagicMock()
        mock_prov.list_events.return_value = [
            {
                'id': 'ext-busy-1',
                'etag': 'etag-busy',
                'summary': 'Team Standup',
                'start_iso': (now + timedelta(hours=8)).isoformat(),
                'end_iso': (now + timedelta(hours=9)).isoformat(),
                'status': 'confirmed',
            }
        ]
        mock_prov.create_event.side_effect = [
            {'id': 'ms-ev-1', 'etag': 'e1'},
            {'id': 'ms-ev-2', 'etag': 'e2'},
        ]

        res = sync_connection_events(conn, provider=mock_prov)
        self.assertEqual(res['stats']['created'], 2)
        self.assertEqual(res['stats']['conflicts'], 1)

        b1.refresh_from_db()
        b_conflict.refresh_from_db()
        self.assertEqual(b1.external_event_id, 'ms-ev-1')
        self.assertEqual(b1.sync_status, 'synced')
        self.assertTrue(b_conflict.has_conflict)

        # Second sync updates instead of creating duplicates
        mock_prov.update_event.return_value = {'id': 'ms-ev-1', 'etag': 'e1b'}
        res2 = sync_connection_events(conn, provider=mock_prov)
        self.assertEqual(res2['stats']['created'], 0)
        self.assertEqual(res2['stats']['updated'], 2)

        # Token revocation handling
        mock_prov.list_events.side_effect = CalendarProviderError('Revoked', status_code=401, is_auth_revoked=True)
        with self.assertRaises(CalendarProviderError):
            sync_connection_events(conn, provider=mock_prov)
        conn.refresh_from_db()
        self.assertEqual(conn.status, 'revoked')

    def test_import_coach_weekly_plan_to_proposed_schedule(self):
        self.client.force_authenticate(user=self.user)
        CoachReport.objects.create(
            user=self.user,
            kind='weekly_plan',
            period_key='2026-W48',
            input_hash='xyz',
            prompt_version='v1.0',
            model_name='mock',
            output={'days': [{'day_name': 'Saturday', 'slots': [{'window': '10:00-11:00', 'minutes': 60, 'subject': 'Math', 'intent': 'Practice'}]}]},
        )
        res = self.client.post('/api/v1/scheduling/from-weekly-plan/')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        self.assertEqual(res.data['created_count'], 1)
        self.assertEqual(res.data['blocks'][0]['status'], 'proposed')
