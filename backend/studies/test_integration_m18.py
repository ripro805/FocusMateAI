import uuid
from datetime import timedelta
from unittest.mock import MagicMock
from django.test import TestCase
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework import status

from studies.models import Subject, StudyTask, StudySession
from scheduling.models import CalendarConnection, ScheduledBlock
from scheduling.sync_service import sync_connection_events

User = get_user_model()


class Module18CrossModuleIntegrationTests(TestCase):
    """
    End-to-end cross-module integration verification for Modules 1-17.
    """

    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(email='qa_m18@focusmate.ai', password='Password123!')
        self.user.profile.role = 'parent'
        self.user.profile.save()

        self.subject = Subject.objects.create(user=self.user, name='Physics', color='#22d3ee')

    def test_end_to_end_task_session_schedule_calendar_and_profile_isolation(self):
        self.client.force_authenticate(user=self.user)

        # 1. Create two student profiles under the same parent account
        list_res = self.client.get('/api/v1/profiles/')
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        p_secondary = self.client.post('/api/v1/profiles/', {
            'display_name': 'Secondary Learner',
            'avatar': '🦉',
            'daily_goal_minutes': 90,
        }, format='json').data

        hdr_sec = {'HTTP_X_FOCUSMATE_PROFILE_ID': p_secondary['id']}

        # 2. Create a task under Secondary Learner
        task_res = self.client.post('/api/v1/tasks/', {
            'title': 'Electromagnetism Problem Set',
            'subject': self.subject.id,
            'priority': 'high',
            'due_date': str(timezone.localdate() + timedelta(days=1)),
            'estimated_minutes': 60,
        }, format='json', **hdr_sec)
        self.assertEqual(task_res.status_code, status.HTTP_201_CREATED)
        task_id = task_res.data['id']

        # 3. Record a Focus Session linked to that task under Secondary Learner
        now = timezone.now()
        sess_res = self.client.post('/api/v1/sessions/', {
            'client_id': str(uuid.uuid4()),
            'task': task_id,
            'started_at': (now - timedelta(minutes=30)).isoformat(),
            'ended_at': now.isoformat(),
            'duration_seconds': 1800,
            'focused_seconds': 1500,
            'reading_seconds': 150,
            'distracted_seconds': 150,
        }, format='json', **hdr_sec)
        self.assertEqual(sess_res.status_code, status.HTTP_201_CREATED)

        # Task progress updated automatically
        task_detail = self.client.get(f'/api/v1/tasks/{task_id}/', **hdr_sec).data
        self.assertEqual(task_detail['actual_focused_seconds'], 1650)
        self.assertEqual(task_detail['time_progress_percentage'], 46)
        self.assertEqual(len(task_detail['linked_sessions']), 1)

        # Default profile must NOT see Secondary Learner's task or session
        self.assertEqual(len(self.client.get('/api/v1/tasks/').data['tasks']), 0)
        self.assertEqual(len(self.client.get('/api/v1/sessions/').data['results']), 0)

        # 4. Generate AI Smart Schedule and approve blocks
        sched_res = self.client.post('/api/v1/scheduling/generate/', {'auto_confirm': False}, format='json', **hdr_sec)
        self.assertEqual(sched_res.status_code, status.HTTP_201_CREATED)
        block_ids = [b['id'] for b in sched_res.data['blocks']]
        if block_ids:
            app_res = self.client.post('/api/v1/scheduling/approve/', {'block_ids': block_ids}, format='json')
            self.assertEqual(app_res.status_code, status.HTTP_200_OK)

        # 5. Sync approved blocks to mocked external calendar
        conn = CalendarConnection.objects.create(user=self.user, provider='google', status='connected')
        conn.set_tokens('acc', 'ref', 3600)
        conn.save()

        mock_prov = MagicMock()
        mock_prov.list_events.return_value = []
        mock_prov.create_event.return_value = {'id': 'g-ev-999', 'etag': 'etag-999'}

        sync_res = sync_connection_events(conn, provider=mock_prov)
        self.assertEqual(sync_res['stats']['errors'], 0)

        # 6. Parent summary view sees Secondary Learner's isolated progress
        summary_res = self.client.get(f'/api/v1/profiles/{p_secondary["id"]}/summary/')
        self.assertEqual(summary_res.status_code, status.HTTP_200_OK)
        self.assertEqual(summary_res.data['sessions_count'], 1)
        self.assertEqual(summary_res.data['tasks_total'], 1)

        # 7. AI Coach task recommendations work cleanly
        coach_res = self.client.get('/api/v1/coach/task-recommendations/')
        self.assertEqual(coach_res.status_code, status.HTTP_200_OK)
