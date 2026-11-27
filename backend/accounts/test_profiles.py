import uuid
from datetime import timedelta
from django.test import TestCase
from django.contrib.auth import get_user_model
from django.utils import timezone
from rest_framework.test import APIClient
from rest_framework import status

from accounts.models import StudentProfile
from studies.models import StudySession, StudyTask
from scheduling.models import ScheduledBlock

User = get_user_model()


class MultiProfileTests(TestCase):
    def setUp(self):
        self.client = APIClient()
        self.parent_user = User.objects.create_user(email='parent@focusmate.ai', password='Password123!')
        self.parent_user.profile.role = 'parent'
        self.parent_user.profile.save()

        self.other_user = User.objects.create_user(email='stranger@focusmate.ai', password='Password123!')

    def test_profile_crud_switch_and_default_protection(self):
        self.client.force_authenticate(user=self.parent_user)

        # GET auto-creates default profile
        list_res = self.client.get('/api/v1/profiles/')
        self.assertEqual(list_res.status_code, status.HTTP_200_OK)
        self.assertEqual(len(list_res.data['profiles']), 1)
        default_id = list_res.data['profiles'][0]['id']
        self.assertTrue(list_res.data['profiles'][0]['is_default'])

        # Cannot delete default profile
        del_default = self.client.delete(f'/api/v1/profiles/{default_id}/')
        self.assertEqual(del_default.status_code, status.HTTP_400_BAD_REQUEST)

        # Create child profile 1 & 2
        c1_res = self.client.post('/api/v1/profiles/', {
            'display_name': 'Amina',
            'avatar': '🦊',
            'daily_goal_minutes': 90,
            'language': 'bn',
        }, format='json')
        self.assertEqual(c1_res.status_code, status.HTTP_201_CREATED)
        c1_id = c1_res.data['id']

        # Edit profile
        patch_res = self.client.patch(f'/api/v1/profiles/{c1_id}/', {'daily_goal_minutes': 150}, format='json')
        self.assertEqual(patch_res.status_code, status.HTTP_200_OK)
        self.assertEqual(patch_res.data['daily_goal_minutes'], 150)

        # Activate child profile
        act_res = self.client.post(f'/api/v1/profiles/{c1_id}/activate/')
        self.assertEqual(act_res.status_code, status.HTTP_200_OK)
        self.assertEqual(act_res.data['active_profile_id'], c1_id)

        # Deleting active non-default profile resets active profile back to default safely
        del_c1 = self.client.delete(f'/api/v1/profiles/{c1_id}/')
        self.assertEqual(del_c1.status_code, status.HTTP_204_NO_CONTENT)
        self.parent_user.profile.refresh_from_db()
        self.assertEqual(str(self.parent_user.profile.active_student_profile_id), default_id)

    def test_complete_data_isolation_across_profiles(self):
        self.client.force_authenticate(user=self.parent_user)
        p1 = self.client.post('/api/v1/profiles/', {'display_name': 'Student A', 'avatar': '🚀'}, format='json').data
        p2 = self.client.post('/api/v1/profiles/', {'display_name': 'Student B', 'avatar': '🌟'}, format='json').data

        # Create session, task, and scheduled block under Student A via header
        hdr_a = {'HTTP_X_FOCUSMATE_PROFILE_ID': p1['id']}
        hdr_b = {'HTTP_X_FOCUSMATE_PROFILE_ID': p2['id']}

        now = timezone.now()
        self.client.post('/api/v1/tasks/', {'title': 'Task Only For A', 'estimated_minutes': 30}, format='json', **hdr_a)
        self.client.post('/api/v1/sessions/', {
            'client_id': str(uuid.uuid4()),
            'started_at': (now - timedelta(minutes=25)).isoformat(),
            'ended_at': now.isoformat(),
            'duration_seconds': 1500,
            'focused_seconds': 1400,
            'distracted_seconds': 100,
        }, format='json', **hdr_a)
        self.client.post('/api/v1/scheduling/blocks/', {
            'title': 'Schedule Only For A',
            'start_at': (now + timedelta(hours=1)).isoformat(),
            'end_at': (now + timedelta(hours=2)).isoformat(),
        }, format='json', **hdr_a)

        # Student A sees all 3 items
        self.assertEqual(len(self.client.get('/api/v1/tasks/', **hdr_a).data['tasks']), 1)
        self.assertEqual(len(self.client.get('/api/v1/sessions/', **hdr_a).data['results']), 1)
        self.assertEqual(len(self.client.get('/api/v1/scheduling/blocks/', **hdr_a).data['blocks']), 1)

        # Student B sees ZERO items from Student A
        self.assertEqual(len(self.client.get('/api/v1/tasks/', **hdr_b).data['tasks']), 0)
        self.assertEqual(len(self.client.get('/api/v1/sessions/', **hdr_b).data['results']), 0)
        self.assertEqual(len(self.client.get('/api/v1/scheduling/blocks/', **hdr_b).data['blocks']), 0)

    def test_idor_protection_and_parent_summary_permissions(self):
        self.client.force_authenticate(user=self.parent_user)
        child = self.client.post('/api/v1/profiles/', {
            'display_name': 'Child Profile',
            'parent_can_view': True,
        }, format='json').data

        # Parent can view summary when parent_can_view=True
        sum_ok = self.client.get(f'/api/v1/profiles/{child["id"]}/summary/')
        self.assertEqual(sum_ok.status_code, status.HTTP_200_OK)

        # When parent_can_view=False, parent summary is blocked
        self.client.patch(f'/api/v1/profiles/{child["id"]}/', {'parent_can_view': False}, format='json')
        sum_denied = self.client.get(f'/api/v1/profiles/{child["id"]}/summary/')
        self.assertEqual(sum_denied.status_code, status.HTTP_403_FORBIDDEN)

        # Stranger user attempting IDOR via URL or X-FocusMate-Profile-Id header is blocked
        self.client.force_authenticate(user=self.other_user)
        idor_detail = self.client.get(f'/api/v1/profiles/{child["id"]}/')
        self.assertEqual(idor_detail.status_code, status.HTTP_404_NOT_FOUND)

        idor_hdr = self.client.get('/api/v1/tasks/', HTTP_X_FOCUSMATE_PROFILE_ID=child['id'])
        self.assertEqual(idor_hdr.status_code, status.HTTP_403_FORBIDDEN)
