import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getClassrooms, joinClassroom } from '../../api/orgs';
import { useT } from '../../i18n/I18nContext';

export default function ClassroomListPage() {
  const { t } = useT();
  const [classrooms, setClassrooms] = useState([]);
  const [joinCode, setJoinCode] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  useEffect(() => {
    loadClasses();
  }, []);

  async function loadClasses() {
    setLoading(true);
    try {
      const data = await getClassrooms();
      setClassrooms(data || []);
    } catch (err) {
      setError(err.message || 'Failed to load enrolled classrooms.');
    } finally {
      setLoading(false);
    }
  }

  async function handleJoin(e) {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    try {
      await joinClassroom(joinCode);
      setJoinCode('');
      setSuccess('Joined classroom successfully!');
      loadClasses();
    } catch (err) {
      setError(err.message || 'Invalid classroom join code.');
    }
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6 text-white">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-extrabold flex items-center gap-3">
            <span>🏫</span>
            <span>My Classrooms & Study Halls</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Join classrooms created by your school or teachers with a code.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-950/40 border border-rose-500/40 rounded-xl text-xs text-rose-300">
          {error}
        </div>
      )}

      {success && (
        <div className="p-3 bg-emerald-950/40 border border-emerald-500/40 rounded-xl text-xs text-emerald-300">
          {success}
        </div>
      )}

      {/* Join Code Bar */}
      <form
        onSubmit={handleJoin}
        className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex gap-3 items-center"
      >
        <input
          type="text"
          required
          value={joinCode}
          onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
          placeholder="Enter class code (e.g. PHY-A101)"
          className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-2.5 text-sm uppercase font-mono tracking-wider text-emerald-400"
        />
        <button
          type="submit"
          className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs rounded-xl shadow-lg shadow-indigo-600/30 transition"
        >
          Join Class
        </button>
      </form>

      {/* Classroom List */}
      {loading ? (
        <div className="p-8 text-center text-slate-400">Loading your classes...</div>
      ) : classrooms.length === 0 ? (
        <div className="p-12 text-center bg-slate-900/60 border border-slate-800 rounded-2xl text-slate-400">
          <div className="text-3xl mb-2">🎓</div>
          <p className="text-sm">You haven't joined any classrooms yet.</p>
          <p className="text-xs text-slate-500 mt-1">
            Ask your teacher for your classroom's join code to get started.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {classrooms.map((cls) => (
            <Link
              key={cls.id}
              to={`/app/classes/${cls.id}`}
              className="bg-slate-900/80 hover:bg-slate-800/80 border border-slate-800 p-5 rounded-2xl transition group block"
            >
              <div className="flex justify-between items-start">
                <h3 className="font-bold text-lg text-white group-hover:text-indigo-400 transition">
                  {cls.name}
                </h3>
                <span className="text-xs font-mono bg-indigo-950 text-indigo-300 border border-indigo-800 px-2 py-0.5 rounded">
                  {cls.code}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-2">
                Institution: <span className="text-slate-300">{cls.org_name || 'Academic Org'}</span>
              </p>
              <div className="flex justify-between items-center text-xs text-slate-500 mt-4 pt-3 border-t border-slate-800">
                <span>{cls.student_count || 0} classmates</span>
                <span className="text-indigo-400 group-hover:underline">Open Study Hall →</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
