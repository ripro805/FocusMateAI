/**
 * FocusMate AI - Module 12 Organization & Classroom API Client.
 */

import { apiFetch } from './client.js';

export async function getOrganizations() {
  return apiFetch('/api/v1/org/');
}

export async function createOrganization(data) {
  return apiFetch('/api/v1/org/', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getOrganization(orgId) {
  return apiFetch(`/api/v1/org/${orgId}/`);
}

export async function updateOrganization(orgId, data) {
  return apiFetch(`/api/v1/org/${orgId}/`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function getOrgMembers(orgId) {
  return apiFetch(`/api/v1/org/${orgId}/members/`);
}

export async function addOrgMember(orgId, data) {
  return apiFetch(`/api/v1/org/${orgId}/members/`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function deleteOrgMember(orgId, memberId) {
  return apiFetch(`/api/v1/org/${orgId}/members/${memberId}/`, {
    method: 'DELETE',
  });
}

export async function getOrgSeats(orgId) {
  return apiFetch(`/api/v1/org/${orgId}/seats/`);
}

export async function assignSeat(orgId, email) {
  return apiFetch(`/api/v1/org/${orgId}/seats/assign/`, {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function revokeSeat(orgId, assignmentId) {
  return apiFetch(`/api/v1/org/${orgId}/seats/revoke/`, {
    method: 'POST',
    body: JSON.stringify({ assignment_id: assignmentId }),
  });
}

export async function setupOrg2FA() {
  return apiFetch('/api/v1/org/2fa/setup/', {
    method: 'POST',
  });
}

export async function verifyOrg2FA(code) {
  return apiFetch('/api/v1/org/2fa/verify/', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

export async function getClassrooms() {
  return apiFetch('/api/v1/classes/');
}

export async function createClassroom(data) {
  return apiFetch('/api/v1/classes/', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getClassroom(classId) {
  return apiFetch(`/api/v1/classes/${classId}/`);
}

export async function joinClassroom(code) {
  return apiFetch('/api/v1/classes/join/', {
    method: 'POST',
    body: JSON.stringify({ code }),
  });
}

export async function getClassroomRoster(classId) {
  return apiFetch(`/api/v1/classes/${classId}/roster/`);
}

export async function updateEnrollmentConsent(classId, consentLevel) {
  return apiFetch(`/api/v1/classes/${classId}/enrollment/`, {
    method: 'PATCH',
    body: JSON.stringify({ consent_level: consentLevel }),
  });
}

export async function getClassroomCohort(classId, weekStart) {
  const query = weekStart ? `?week_start=${encodeURIComponent(weekStart)}` : '';
  return apiFetch(`/api/v1/classes/${classId}/cohort/${query}`);
}

export async function getStudentSummary(classId, studentId) {
  return apiFetch(`/api/v1/classes/${classId}/students/${studentId}/summary/`);
}

export async function getClassroomStudyHall(classId) {
  return apiFetch(`/api/v1/classes/${classId}/hall/`);
}

export async function pingClassroomStudyHall(classId, focusScore) {
  return apiFetch(`/api/v1/classes/${classId}/hall/`, {
    method: 'POST',
    body: JSON.stringify({ focus_score: focusScore }),
  });
}

export async function getClassroomAnnouncements(classId) {
  return apiFetch(`/api/v1/classes/${classId}/announcements/`);
}

export async function createClassroomAnnouncement(classId, data) {
  return apiFetch(`/api/v1/classes/${classId}/announcements/`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getOrgAudits(orgId) {
  return apiFetch(`/api/v1/org/${orgId}/audits/`);
}
