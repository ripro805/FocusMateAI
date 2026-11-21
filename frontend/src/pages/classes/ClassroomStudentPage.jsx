import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  getClassroom,
  getClassroomStudyHall,
  pingClassroomStudyHall,
  getClassroomAnnouncements,
} from '../../api/orgs';
import StudentConsentModal from '../../components/org/StudentConsentModal';
import { useT } from '../../i18n/I18nContext';

export default function ClassroomStudentPage() {
  const { classId } = useParams();
  const { t } = useT();

  const [classroom, setClassroom] = useState(null);
  const [studyHall, setStudyHall] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [isConsentModalOpen, setIsConsentModalOpen] = useState(false);
  const [consentTier, setConsentTier] = useState('aggregate');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadClassroom();
  }, [classId]);

  async function loadClassroom() {
    setLoading(true);
    try {
      const [cls, hall, anns] = await Promise.all([
        getClassroom(classId),
        getClassroomStudyHall(classId),
        getClassroomAnnouncements(classId),
      ]);
      setClassroom(cls);
      setStudyHall(hall);
      setAnnouncements(anns || []);
    } catch (err) {
      setError(err.message || 'Failed to load classroom.');
    } finally {
      setLoading(false);
    }
  }

  async function handlePingStudyHall() {
    try {
      const res = await pingClassroomStudyHall(classId, 85);
      setStudyHall((prev) => ({
        ...prev,
        is_live: true,
        active_students_count: res.active_students,
        avg_focus_score: res.room_focus,
      }));
    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6 text-white">
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <Link to="/app/classes" className="hover:text-white">Classrooms</Link>
        <span>/</span>
        <span className="text-white">{classroom?.name || 'Classroom'}</span>
      </div>

      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold">{classroom?.name}</h1>
          <p className="text-xs text-slate-400 mt-1">
            Subject: {classroom?.subject || 'General'} • Institution: {classroom?.org_name}
          </p>
        </div>

        <button
          onClick={() => setIsConsentModalOpen(true)}
          className="text-xs px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl transition flex items-center gap-2"
        >
          <span>🔒</span>
          <span>Privacy & Consent ({consentTier})</span>
        </button>
      </div>

      {error && (
        <div className="p-3 bg-rose-950/40 border border-rose-500/40 rounded-xl text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Study Hall Section */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="text-lg font-bold">Classroom Virtual Study Hall</h3>
            <p className="text-xs text-slate-400 mt-1">
              Synchronized study hall with your classmates.
            </p>
          </div>
          <button
            onClick={handlePingStudyHall}
            className="text-xs px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-medium rounded-xl transition"
          >
            Check In to Study Hall
          </button>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="p-6 bg-slate-800/60 rounded-2xl border border-slate-700/60 text-center">
            <div className="text-xs text-slate-400 uppercase font-semibold">Active Classmates</div>
            <div className="text-3xl font-extrabold text-white mt-1">
              {studyHall?.active_students_count || 0}
            </div>
          </div>
          <div className="p-6 bg-slate-800/60 rounded-2xl border border-slate-700/60 text-center">
            <div className="text-xs text-slate-400 uppercase font-semibold">Room Average Focus</div>
            <div className="text-3xl font-extrabold text-emerald-400 mt-1">
              {studyHall?.avg_focus_score || 0}%
            </div>
          </div>
        </div>
      </div>

      {/* Announcements */}
      <div className="space-y-4">
        <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Class Announcements</h3>
        {announcements.length === 0 ? (
          <div className="p-6 bg-slate-900/60 rounded-xl border border-slate-800 text-center text-xs text-slate-500">
            No announcements posted yet.
          </div>
        ) : (
          announcements.map((a) => (
            <div key={a.id} className="p-5 bg-slate-900/80 border border-slate-800 rounded-xl space-y-2">
              <div className="flex justify-between items-start">
                <h4 className="font-bold text-white text-sm">{a.title}</h4>
                <span className="text-[10px] text-slate-500">{new Date(a.created_at).toLocaleDateString()}</span>
              </div>
              <p className="text-xs text-slate-300 leading-relaxed">{a.content}</p>
            </div>
          ))
        )}
      </div>

      <StudentConsentModal
        isOpen={isConsentModalOpen}
        onClose={() => setIsConsentModalOpen(false)}
        classroomId={classId}
        currentConsent={consentTier}
        onUpdated={(tier) => setConsentTier(tier)}
      />
    </div>
  );
}
