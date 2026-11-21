import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  getClassroom,
  getClassroomRoster,
  getClassroomCohort,
  getStudentSummary,
  getClassroomStudyHall,
  getClassroomAnnouncements,
  createClassroomAnnouncement,
} from '../../api/orgs';
import CohortAnalyticsChart from '../../components/org/CohortAnalyticsChart';
import TwoFactorModal from '../../components/org/TwoFactorModal';
import { useT } from '../../i18n/I18nContext';

export default function ClassroomDetailPage() {
  const { classId } = useParams();
  const { t } = useT();

  const [classroom, setClassroom] = useState(null);
  const [activeTab, setActiveTab] = useState('cohort'); // 'cohort' | 'roster' | 'hall' | 'announcements'
  const [cohortData, setCohortData] = useState(null);
  const [roster, setRoster] = useState([]);
  const [studyHall, setStudyHall] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // 2FA & Student Inspection state
  const [is2FAModalOpen, setIs2FAModalOpen] = useState(false);
  const [targetStudent, setTargetStudent] = useState(null);
  const [inspectedSummary, setInspectedSummary] = useState(null);
  const [inspectError, setInspectError] = useState(null);

  // New Announcement
  const [annTitle, setAnnTitle] = useState('');
  const [annContent, setAnnContent] = useState('');

  useEffect(() => {
    loadClassroom();
  }, [classId]);

  useEffect(() => {
    if (activeTab === 'cohort') loadCohort();
    if (activeTab === 'roster') loadRoster();
    if (activeTab === 'hall') loadStudyHall();
    if (activeTab === 'announcements') loadAnnouncements();
  }, [classId, activeTab]);

  async function loadClassroom() {
    setLoading(true);
    try {
      const cls = await getClassroom(classId);
      setClassroom(cls);
      const cohort = await getClassroomCohort(classId);
      setCohortData(cohort);
    } catch (err) {
      setError(err.message || 'Failed to load classroom.');
    } finally {
      setLoading(false);
    }
  }

  async function loadCohort() {
    try {
      const data = await getClassroomCohort(classId);
      setCohortData(data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadRoster() {
    try {
      const data = await getClassroomRoster(classId);
      setRoster(data || []);
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadStudyHall() {
    try {
      const data = await getClassroomStudyHall(classId);
      setStudyHall(data);
    } catch (err) {
      setError(err.message);
    }
  }

  async function loadAnnouncements() {
    try {
      const data = await getClassroomAnnouncements(classId);
      setAnnouncements(data || []);
    } catch (err) {
      setError(err.message);
    }
  }

  async function handlePostAnnouncement(e) {
    e.preventDefault();
    try {
      await createClassroomAnnouncement(classId, { title: annTitle, content: annContent });
      setAnnTitle('');
      setAnnContent('');
      loadAnnouncements();
    } catch (err) {
      setError(err.message);
    }
  }

  async function handleInspectStudent(student) {
    setTargetStudent(student);
    setInspectError(null);
    setInspectedSummary(null);
    try {
      const summary = await getStudentSummary(classId, student.id);
      setInspectedSummary(summary);
    } catch (err) {
      if (err.status === 403 && err.message?.includes('2FA')) {
        setIs2FAModalOpen(true);
      } else {
        setInspectError(err.message || 'Unable to inspect student summary.');
      }
    }
  }

  async function on2FASuccess() {
    if (targetStudent) {
      try {
        const summary = await getStudentSummary(classId, targetStudent.id);
        setInspectedSummary(summary);
      } catch (err) {
        setInspectError(err.message);
      }
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-6 text-white">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <Link to="/org" className="hover:text-white">Institutions</Link>
        <span>/</span>
        <span className="text-white">{classroom?.org_name || 'Organization'}</span>
        <span>/</span>
        <span>{classroom?.name || 'Classroom'}</span>
      </div>

      {/* Classroom Header */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold">{classroom?.name}</h1>
            <span className="px-3 py-1 bg-indigo-950 text-indigo-300 border border-indigo-800 rounded-lg font-mono text-sm">
              Code: {classroom?.code}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Subject: <span className="text-slate-300">{classroom?.subject || 'All Subjects'}</span> • Grade Level:{' '}
            <span className="text-slate-300">{classroom?.grade_level || 'General'}</span>
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => navigator.clipboard.writeText(classroom?.code || '')}
            className="text-xs px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-xl transition"
          >
            📋 Copy Join Code
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-950/40 border border-rose-500/40 rounded-xl text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-800 gap-4 text-sm font-semibold">
        <button
          onClick={() => setActiveTab('cohort')}
          className={`pb-3 transition border-b-2 ${
            activeTab === 'cohort'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          📊 Cohort K-Anonymity Analytics
        </button>
        <button
          onClick={() => setActiveTab('roster')}
          className={`pb-3 transition border-b-2 ${
            activeTab === 'roster'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          👥 Student Roster ({roster.length || classroom?.student_count || 0})
        </button>
        <button
          onClick={() => setActiveTab('hall')}
          className={`pb-3 transition border-b-2 ${
            activeTab === 'hall'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          🏛️ Live Study Hall
        </button>
        <button
          onClick={() => setActiveTab('announcements')}
          className={`pb-3 transition border-b-2 ${
            activeTab === 'announcements'
              ? 'border-indigo-500 text-indigo-400'
              : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          📢 Announcements
        </button>
      </div>

      {/* Tab 1: Cohort Analytics */}
      {activeTab === 'cohort' && <CohortAnalyticsChart cohortData={cohortData} />}

      {/* Tab 2: Student Roster */}
      {activeTab === 'roster' && (
        <div className="space-y-6">
          <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-800/60 text-xs uppercase text-slate-400 border-b border-slate-800">
                <tr>
                  <th className="px-6 py-3">Student Identifier</th>
                  <th className="px-6 py-3">Consent Tier</th>
                  <th className="px-6 py-3">Enrolled At</th>
                  <th className="px-6 py-3 text-right">Individual Summary</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800">
                {roster.map((enr) => {
                  const isIndividual = enr.consent_level === 'individual';
                  return (
                    <tr key={enr.id} className="hover:bg-slate-800/30">
                      <td className="px-6 py-4">
                        {isIndividual ? (
                          <div>
                            <div className="font-semibold text-white">
                              {enr.student?.display_name || enr.student?.email}
                            </div>
                            <div className="text-xs text-slate-500">{enr.student?.email}</div>
                          </div>
                        ) : (
                          <div className="font-mono text-xs text-indigo-300 bg-indigo-950/40 px-2.5 py-1 rounded-md border border-indigo-900/60 inline-block">
                            {enr.student_pseudonym}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`text-xs px-2.5 py-0.5 rounded-full font-medium ${
                            isIndividual
                              ? 'bg-emerald-950 text-emerald-300 border border-emerald-800'
                              : enr.consent_level === 'none'
                              ? 'bg-rose-950 text-rose-300 border border-rose-800'
                              : 'bg-indigo-950 text-indigo-300 border border-indigo-800'
                          }`}
                        >
                          {enr.consent_level}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-400">
                        {new Date(enr.enrolled_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {isIndividual ? (
                          <button
                            onClick={() => handleInspectStudent(enr.student)}
                            className="text-xs px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg transition"
                          >
                            Inspect Weekly Summary
                          </button>
                        ) : (
                          <span className="text-xs text-slate-500 italic">Opted out of individual review</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Inspected Summary Modal / Drawer */}
          {(inspectedSummary || inspectError) && (
            <div className="p-6 bg-slate-900 border border-slate-700 rounded-2xl space-y-4">
              <div className="flex justify-between items-center border-b border-slate-800 pb-3">
                <h4 className="font-bold text-white flex items-center gap-2">
                  <span>🛡️</span>
                  <span>Weekly Summary: {inspectedSummary?.display_name || targetStudent?.email}</span>
                </h4>
                <button
                  onClick={() => {
                    setInspectedSummary(null);
                    setInspectError(null);
                  }}
                  className="text-xs text-slate-400 hover:text-white"
                >
                  ✕ Close
                </button>
              </div>

              {inspectError ? (
                <div className="text-xs text-rose-300 bg-rose-950/50 p-3 rounded-xl border border-rose-500/40">
                  {inspectError}
                </div>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="p-3 bg-slate-800/60 rounded-xl">
                    <div className="text-xs text-slate-400">Total Study Time</div>
                    <div className="text-xl font-bold text-white mt-1">
                      {Math.round((inspectedSummary.total_study_seconds || 0) / 3600)} hrs
                    </div>
                  </div>
                  <div className="p-3 bg-slate-800/60 rounded-xl">
                    <div className="text-xs text-slate-400">Average Focus Score</div>
                    <div className="text-xl font-bold text-emerald-400 mt-1">
                      {inspectedSummary.avg_focus_score}%
                    </div>
                  </div>
                  <div className="p-3 bg-slate-800/60 rounded-xl">
                    <div className="text-xs text-slate-400">Active Study Days</div>
                    <div className="text-xl font-bold text-indigo-400 mt-1">
                      {inspectedSummary.days_studied} days
                    </div>
                  </div>
                  <div className="p-3 bg-slate-800/60 rounded-xl">
                    <div className="text-xs text-slate-400">Completed Sessions</div>
                    <div className="text-xl font-bold text-white mt-1">
                      {inspectedSummary.sessions_count}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Study Hall */}
      {activeTab === 'hall' && (
        <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-6">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-lg font-bold">{studyHall?.title || 'Virtual Study Hall'}</h3>
              <p className="text-xs text-slate-400 mt-1">
                Real-time synchronized study hall for students in this classroom.
              </p>
            </div>
            <span
              className={`px-3 py-1 text-xs rounded-full font-bold ${
                studyHall?.is_live
                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-700 animate-pulse'
                  : 'bg-slate-800 text-slate-400'
              }`}
            >
              {studyHall?.is_live ? '● Live Now' : 'Quiet Period'}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-6 bg-slate-800/60 rounded-2xl border border-slate-700/60 text-center">
              <div className="text-xs text-slate-400 uppercase font-semibold">Active Students Now</div>
              <div className="text-4xl font-extrabold text-white mt-2">
                {studyHall?.active_students_count || 0}
              </div>
            </div>
            <div className="p-6 bg-slate-800/60 rounded-2xl border border-slate-700/60 text-center">
              <div className="text-xs text-slate-400 uppercase font-semibold">Live Room Average Focus</div>
              <div className="text-4xl font-extrabold text-emerald-400 mt-2">
                {studyHall?.avg_focus_score || 0}%
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 4: Announcements */}
      {activeTab === 'announcements' && (
        <div className="space-y-6">
          <form
            onSubmit={handlePostAnnouncement}
            className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-3"
          >
            <h4 className="text-sm font-bold text-white uppercase tracking-wider">Post Classroom Announcement</h4>
            <input
              type="text"
              required
              value={annTitle}
              onChange={(e) => setAnnTitle(e.target.value)}
              placeholder="Announcement title"
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white"
            />
            <textarea
              required
              rows={3}
              value={annContent}
              onChange={(e) => setAnnContent(e.target.value)}
              placeholder="Write announcement text..."
              className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs rounded-xl transition"
              >
                Post to Classroom
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {announcements.map((a) => (
              <div key={a.id} className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-2">
                <div className="flex justify-between items-start">
                  <h4 className="font-bold text-white text-base">{a.title}</h4>
                  <span className="text-xs text-slate-500">
                    {new Date(a.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm text-slate-300 whitespace-pre-wrap">{a.content}</p>
                <div className="text-xs text-slate-500 pt-2 border-t border-slate-800">
                  Posted by: {a.author_name || a.author_email}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <TwoFactorModal
        isOpen={is2FAModalOpen}
        onClose={() => setIs2FAModalOpen(false)}
        onSuccess={on2FASuccess}
      />
    </div>
  );
}
