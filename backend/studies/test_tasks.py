import uuid
from datetime import timedelta
from django.test import TestCase
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework import status

from coach.models import CoachReport
from studies.models import Subject, StudyTask, Subtask, TaskChecklistItem, StudySession

User = get_user_model()


class SmartTaskPlannerTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.user = User.objects.create_user(email='planner@focusmate.ai', password='Password123!')
        self.other_user = User.objects.create_user(email='other@focusmate.ai', password='Password123!')
        self.subject = Subject.objects.create(user=self.user, name='Physics', color='#22d3ee')
        self.other_subject = Subject.objects.create(user=self.other_user, name='Biology', color='#34d399')

    def test_task_crud_and_ownership_isolation(self):
        self.client.force_authenticate(user=self.user)

        # Create task
        res = self.client.post('/api/v1/tasks/', {
            'title': 'Review Quantum Mechanics Chapter 4',
            'description': 'Solve 15 practice problems',
            'subject': self.subject.id,
            'priority': 'high',
            'category': 'exam_prep',
            'status': 'todo',
            'due_date': str(timezone.localdate()),
            'estimated_minutes': 90,
        })
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        task_id = res.data['id']
        self.assertEqual(res.data['subject_name'], 'Physics')
        self.assertEqual(res.data['subtask_progress']['percentage'], 0)

        # Reject cross-user subject
        bad_res = self.client.post('/api/v1/tasks/', {
            'title': 'Cross User Subject Test',
            'subject': self.other_subject.id,
            'estimated_minutes': 30,
        })
        self.assertEqual(bad_res.status_code, status.HTTP_400_BAD_REQUEST)

        # Other user cannot read or modify task
        self.client.force_authenticate(user=self.other_user)
        get_other = self.client.get(f'/api/v1/tasks/{task_id}/')
        self.assertEqual(get_other.status_code, status.HTTP_404_NOT_FOUND)
        patch_other = self.client.patch(f'/api/v1/tasks/{task_id}/', {'status': 'completed'})
        self.assertEqual(patch_other.status_code, status.HTTP_404_NOT_FOUND)

    def test_subtasks_and_checklist_persistence_and_progress(self):
        self.client.force_authenticate(user=self.user)
        task = StudyTask.objects.create(
            user=self.user,
            subject=self.subject,
            title='Organic Chemistry Notes',
            estimated_minutes=60,
        )

        # Create 2 subtasks
        s1 = self.client.post(f'/api/v1/tasks/{task.id}/subtasks/', {'title': 'Read Alkane notes'})
        s2 = self.client.post(f'/api/v1/tasks/{task.id}/subtasks/', {'title': 'Draw reaction mechanisms'})
        self.assertEqual(s1.status_code, status.HTTP_201_CREATED)
        self.assertEqual(s2.status_code, status.HTTP_201_CREATED)

        # Toggle s1 complete -> progress 50%
        self.client.patch(f'/api/v1/tasks/{task.id}/subtasks/{s1.data["id"]}/', {'is_completed': True})
        detail = self.client.get(f'/api/v1/tasks/{task.id}/').data
        self.assertEqual(detail['subtask_progress'], {'total': 2, 'completed': 1, 'percentage': 50})

        # Add checklist items and toggle one
        c1 = self.client.post(f'/api/v1/tasks/{task.id}/checklist/', {'text': 'Bring periodic table'})
        c2 = self.client.post(f'/api/v1/tasks/{task.id}/checklist/', {'text': 'Prepare flashcards'})
        self.assertEqual(c1.status_code, status.HTTP_201_CREATED)
        self.client.patch(f'/api/v1/tasks/{task.id}/checklist/{c1.data["id"]}/', {'is_completed': True})

        detail_after = self.client.get(f'/api/v1/tasks/{task.id}/').data
        self.assertEqual(detail_after['checklist_progress'], {'total': 2, 'completed': 1, 'percentage': 50})

        # Delete subtask -> progress updates accurately to 0% (not division by zero)
        self.client.delete(f'/api/v1/tasks/{task.id}/subtasks/{s1.data["id"]}/')
        self.client.delete(f'/api/v1/tasks/{task.id}/subtasks/{s2.data["id"]}/')
        detail_empty = self.client.get(f'/api/v1/tasks/{task.id}/').data
        self.assertEqual(detail_empty['subtask_progress'], {'total': 0, 'completed': 0, 'percentage': 0})

    def test_dashboard_buckets_filters_and_sorting(self):
        self.client.force_authenticate(user=self.user)
        today = timezone.localdate()

        StudyTask.objects.create(
            user=self.user, title='Overdue Task', priority='urgent',
            due_date=today - timedelta(days=2), status='todo'
        )
        StudyTask.objects.create(
            user=self.user, title='Today Task', priority='high',
            due_date=today, status='in_progress'
        )
        StudyTask.objects.create(
            user=self.user, title='Upcoming Task', priority='low',
            due_date=today + timedelta(days=3), status='todo'
        )
        StudyTask.objects.create(
            user=self.user, title='Done Task', priority='medium',
            due_date=today, status='completed', completed_at=timezone.now()
        )

        res = self.client.get('/api/v1/tasks/?sort=priority')
        self.assertEqual(res.status_code, status.HTTP_200_OK)
        stats = res.data['stats']
        self.assertEqual(stats['total_count'], 4)
        self.assertEqual(stats['overdue_count'], 1)
        self.assertEqual(stats['today_count'], 1)
        self.assertEqual(stats['upcoming_count'], 1)
        self.assertEqual(stats['completed_count'], 1)
        self.assertEqual(stats['high_priority_count'], 2)
        self.assertEqual(stats['completion_rate'], 25)
        self.assertEqual(res.data['tasks'][0]['title'], 'Overdue Task')

        overdue_res = self.client.get('/api/v1/tasks/?bucket=overdue')
        self.assertEqual(len(overdue_res.data['tasks']), 1)
        self.assertEqual(overdue_res.data['tasks'][0]['title'], 'Overdue Task')

    def test_session_linking_updates_actual_focused_time_and_safe_delete(self):
        self.client.force_authenticate(user=self.user)
        task = StudyTask.objects.create(
            user=self.user,
            subject=self.subject,
            title='Calculus Problem Set',
            estimated_minutes=60,
        )

        now = timezone.now()
        res = self.client.post('/api/v1/sessions/', {
            'client_id': str(uuid.uuid4()),
            'task': str(task.id),
            'started_at': (now - timedelta(minutes=30)).isoformat(),
            'ended_at': now.isoformat(),
            'duration_seconds': 1800,
            'focused_seconds': 1500,
            'reading_seconds': 120,
            'distracted_seconds': 180,
        }, format='json')
        self.assertEqual(res.status_code, status.HTTP_201_CREATED)
        session_id = res.data['id']

        task.refresh_from_db()
        self.assertEqual(task.actual_focused_seconds, 1620)  # 1500 + 120

        detail = self.client.get(f'/api/v1/tasks/{task.id}/').data
        self.assertEqual(detail['actual_focused_minutes'], 27.0)
        self.assertEqual(detail['time_progress_percentage'], 45)
        self.assertEqual(len(detail['linked_sessions']), 1)

        # Safe delete task keeps StudySession intact
        del_res = self.client.delete(f'/api/v1/tasks/{task.id}/')
        self.assertEqual(del_res.status_code, status.HTTP_204_NO_CONTENT)
        session = StudySession.objects.get(id=session_id)
        self.assertIsNone(session.task)

    def test_task_reminders_and_ai_coach_recommendations(self):
        self.client.force_authenticate(user=self.user)
        now = timezone.now()
        today = timezone.localdate()

        t_due = StudyTask.objects.create(
            user=self.user, subject=self.subject, title='Lab Report',
            priority='urgent', deadline=now + timedelta(hours=6), estimated_minutes=50
        )
        StudyTask.objects.create(
            user=self.user, subject=self.subject, title='Old Essay',
            priority='medium', due_date=today - timedelta(days=1), estimated_minutes=40
        )
        # Create a weekly plan to verify plan linkage
        CoachReport.objects.create(
            user=self.user,
            kind='weekly_plan',
            period_key='2026-W48',
            input_hash='abc123',
            prompt_version='v1.0',
            model_name='mock',
            output={'days': [{'day': 'Friday', 'blocks': [{'subject': 'Physics', 'time': '18:00-19:00'}]}]},
        )

        rem_res = self.client.get('/api/v1/tasks/reminders/')
        self.assertEqual(rem_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(rem_res.data['upcoming_deadlines']), 1)
        self.assertEqual(len(rem_res.data['overdue_tasks']), 1)

        # Respect disabled reminders setting
        self.user.profile.settings = {'taskRemindersEnabled': False}
        self.user.profile.save()
        rem_off = self.client.get('/api/v1/tasks/reminders/')
        self.assertFalse(rem_off.data['reminders_enabled'])
        self.assertEqual(rem_off.data['upcoming_deadlines'], [])

        # Coach task recommendations
        coach_res = self.client.get('/api/v1/coach/task-recommendations/')
        self.assertEqual(coach_res.status_code, status.HTTP_200_OK)
        self.assertEqual(coach_res.data['incomplete_count'], 2)
        recs = coach_res.data['recommendations']
        lab_rec = next((r for r in recs if r['title'] == 'Lab Report'), None)
        self.assertIsNotNone(lab_rec)
        self.assertIsNotNone(lab_rec['weekly_plan_slot'])
        self.assertEqual(lab_rec['actual_focused_minutes'], 0.0)
