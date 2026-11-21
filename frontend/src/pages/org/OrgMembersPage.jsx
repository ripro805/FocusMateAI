import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getOrgMembers, addOrgMember, deleteOrgMember, getOrganization } from '../../api/orgs';
import { useT } from '../../i18n/I18nContext';

export default function OrgMembersPage() {
  const { orgId } = useParams();
  const { t } = useT();
  const [org, setOrg] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newEmail, setNewEmail] = useState('');
  const [newRole, setNewRole] = useState('teacher');
  const [error, setError] = useState(null);

  useEffect(() => {
    loadMembers();
  }, [orgId]);

  async function loadMembers() {
    setLoading(true);
    try {
      const [orgData, memberData] = await Promise.all([
        getOrganization(orgId),
        getOrgMembers(orgId),
      ]);
      setOrg(orgData);
      setMembers(memberData || []);
    } catch (err) {
      setError(err.message || 'Failed to load organization members.');
    } finally {
      setLoading(false);
    }
  }

  async function handleAddMember(e) {
    e.preventDefault();
    setError(null);
    try {
      await addOrgMember(orgId, { email: newEmail, role: newRole });
      setNewEmail('');
      loadMembers();
    } catch (err) {
      setError(err.message || 'Failed to add staff member.');
    }
  }

  async function handleRemove(memberId) {
    if (!confirm('Are you sure you want to remove this staff member?')) return;
    try {
      await deleteOrgMember(orgId, memberId);
      loadMembers();
    } catch (err) {
      setError(err.message || 'Failed to remove staff member.');
    }
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center gap-2 text-xs text-slate-400">
        <Link to="/org" className="hover:text-white">Institutions</Link>
        <span>/</span>
        <span className="text-white">{org?.name || 'Organization'}</span>
        <span>/</span>
        <span>Staff & Teachers</span>
      </div>

      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-white flex items-center gap-2">
            <span>👥</span>
            <span>Staff & Teacher Roster</span>
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Authorize teachers and staff members to manage classrooms and view student data.
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3 bg-rose-950/40 border border-rose-500/40 rounded-xl text-xs text-rose-300">
          {error}
        </div>
      )}

      {/* Add Member Bar */}
      <form
        onSubmit={handleAddMember}
        className="bg-slate-900/80 border border-slate-800 rounded-2xl p-4 flex flex-col md:flex-row gap-3 items-center"
      >
        <input
          type="email"
          required
          value={newEmail}
          onChange={(e) => setNewEmail(e.target.value)}
          placeholder="Teacher's registered email"
          className="w-full md:flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-sm text-white"
        />
        <select
          value={newRole}
          onChange={(e) => setNewRole(e.target.value)}
          className="bg-slate-800 border border-slate-700 rounded-xl px-3 py-2 text-sm text-white"
        >
          <option value="teacher">Teacher</option>
          <option value="admin">Administrator</option>
          <option value="staff">Staff</option>
        </select>
        <button
          type="submit"
          className="w-full md:w-auto px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs rounded-xl transition"
        >
          Add Staff Member
        </button>
      </form>

      {/* Member Table */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-2xl overflow-hidden">
        <table className="w-full text-left text-sm text-slate-300">
          <thead className="bg-slate-800/60 text-xs uppercase text-slate-400 border-b border-slate-800">
            <tr>
              <th className="px-6 py-3">Member</th>
              <th className="px-6 py-3">Role</th>
              <th className="px-6 py-3">2FA Security Status</th>
              <th className="px-6 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800">
            {members.map((m) => (
              <tr key={m.id} className="hover:bg-slate-800/30">
                <td className="px-6 py-4">
                  <div className="font-medium text-white">{m.user?.display_name || m.user?.email}</div>
                  <div className="text-xs text-slate-500">{m.user?.email}</div>
                </td>
                <td className="px-6 py-4 capitalize">
                  <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-950 text-indigo-300 border border-indigo-800">
                    {m.role}
                  </span>
                </td>
                <td className="px-6 py-4 text-xs">
                  {m.is_totp_active ? (
                    <span className="text-emerald-400 flex items-center gap-1">
                      <span>✓</span> 2FA Verified Active
                    </span>
                  ) : m.has_totp ? (
                    <span className="text-amber-400">Configured (Session Expired)</span>
                  ) : (
                    <span className="text-slate-500">Not Configured</span>
                  )}
                </td>
                <td className="px-6 py-4 text-right">
                  {m.role !== 'owner' && (
                    <button
                      onClick={() => handleRemove(m.id)}
                      className="text-xs text-rose-400 hover:text-rose-300"
                    >
                      Remove
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
