import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getOrgSeats, assignSeat, revokeSeat, getOrganization } from '../../api/orgs';
import { useT } from '../../i18n/I18nContext';

export default function OrgSeatsPage() {
  const { orgId } = useParams();
  const { t } = useT();
  const [org, setOrg] = useState(null);
  const [licenseData, setLicenseData] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [studentEmail, setStudentEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    loadSeats();
  }, [orgId]);

  async function loadSeats() {
    setLoading(true);
    try {
      const [orgRes, seatRes] = await Promise.all([
        getOrganization(orgId),
        getOrgSeats(orgId),
      ]);
      setOrg(orgRes);
      setLicenseData(seatRes.license);
      setAssignments(seatRes.assignments || []);
    } catch (err) {
      setError(err.message || 'Failed to load seat licenses.');
    } finally {
      setLoading(false);
    }
  }

  async function handleAssign(e) {
    e.preventDefault();
    setError(null);
    try {
      await assignSeat(orgId, studentEmail);
      setStudentEmail('');
      loadSeats();
    } catch (err) {
      setError(err.message || 'Failed to assign seat license.');
    }
  }

  async function handleRevoke(assignmentId) {
    if (!confirm('Are you sure you want to revoke this student seat license?')) return;
    try {
      await revokeSeat(orgId, assignmentId);
      loadSeats();
    } catch (err) {
      setError(err.message || 'Failed to revoke seat.');
    }
  }

  const totalSeats = licenseData?.total_seats || 0;
  const activeSeats = licenseData?.active_seats || 0;
  const availableSeats = licenseData?.available_seats || 0;

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6 text-white">
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <Link to="/org" className="hover:text-white">Institutions</Link>
        <span>/</span>
        <span className="text-white">{org?.name || 'Organization'}</span>
        <span>/</span>
        <span>Seat Licenses</span>
      </div>

      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <span>🎟️</span>
            <span>Student Seat License Management</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Allocate institution-paid FocusMate AI premium access to student accounts without credit card checkout.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-950/40 border border-rose-500/40 rounded-xl text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Meter Bar */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
          <div className="text-xs text-slate-400 uppercase font-semibold">Total Purchased Seats</div>
          <div className="text-3xl font-extrabold text-white mt-1">{totalSeats}</div>
        </div>
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
          <div className="text-xs text-slate-400 uppercase font-semibold">Currently Assigned</div>
          <div className="text-3xl font-extrabold text-indigo-400 mt-1">{activeSeats}</div>
        </div>
        <div className="p-4 bg-slate-900 border border-slate-800 rounded-2xl">
          <div className="text-xs text-slate-400 uppercase font-semibold">Remaining Available Seats</div>
          <div className="text-3xl font-extrabold text-emerald-400 mt-1">{availableSeats}</div>
        </div>
      </div>

      {/* Assign Form */}
      <form
        onSubmit={handleAssign}
        className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row gap-3 items-center"
      >
        <input
          type="email"
          required
          value={studentEmail}
          onChange={(e) => setStudentEmail(e.target.value)}
          placeholder="Student registered email"
          className="w-full md:flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white"
        />
        <button
          type="submit"
          disabled={availableSeats <= 0}
          className="w-full md:w-auto px-5 py-2 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-medium text-xs rounded-xl transition"
        >
          Assign Seat License
        </button>
      </form>

      {/* Assignments Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-slate-800/60 text-xs uppercase text-slate-400 border-b border-slate-800">
            <tr>
              <th className="px-6 py-3">Student</th>
              <th className="px-6 py-3">Assigned Date</th>
              <th className="px-6 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {assignments.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-6 py-8 text-center text-slate-500 text-xs">
                  No seats assigned yet. Enter a student's email above to grant an org pass.
                </td>
              </tr>
            ) : (
              assignments.map((a) => (
                <tr key={a.assignment_id} className="hover:bg-slate-800/30">
                  <td className="px-6 py-4">
                    <div className="font-medium text-white">{a.display_name || a.email}</div>
                    <div className="text-xs text-slate-500">{a.email}</div>
                  </td>
                  <td className="px-6 py-4 text-xs text-slate-400">
                    {new Date(a.assigned_at).toLocaleDateString()}
                  </td>
                  <td className="px-6 py-4 text-right">
                    <button
                      onClick={() => handleRevoke(a.assignment_id)}
                      className="text-xs text-rose-400 hover:text-rose-300"
                    >
                      Revoke Seat
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
