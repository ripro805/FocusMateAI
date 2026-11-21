import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getOrganizations, createOrganization, getClassrooms } from '../../api/orgs';
import { useT } from '../../i18n/I18nContext';

export default function OrgDashboardPage() {
  const { t } = useT();
  const [orgs, setOrgs] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newOrgName, setNewOrgName] = useState('');
  const [newOrgEmail, setNewOrgEmail] = useState('');
  const [error, setError] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    setLoading(true);
    try {
      const [orgData, classData] = await Promise.all([getOrganizations(), getClassrooms()]);
      setOrgs(orgData || []);
      setClassrooms(classData || []);
    } catch (err) {
      setError(err.message || 'Failed to load organization data.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCreateOrg(e) {
    e.preventDefault();
    setError(null);
    try {
      const slug = newOrgName.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');
      await createOrganization({
        name: newOrgName,
        slug,
        billing_contact_email: newOrgEmail,
      });
      setShowCreateModal(false);
      setNewOrgName('');
      setNewOrgEmail('');
      loadData();
    } catch (err) {
      setError(err.message || 'Failed to create organization.');
    }
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-white flex items-center gap-3">
            <span>🏫</span>
            <span>{t('org.dashboardTitle') || 'Institution & Classroom Portal'}</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            {t('org.dashboardSubtitle') ||
              'Manage classrooms, student seat licenses, and aggregate privacy-preserving cohort reports.'}
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm shadow-lg shadow-indigo-600/30 transition"
        >
          <span>+</span>
          <span>{t('org.createOrg') || 'Register Institution'}</span>
        </button>
      </div>

      {error && (
        <div className="p-4 bg-rose-950/40 border border-rose-500/40 rounded-xl text-rose-300 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="p-12 text-center text-slate-400">Loading organizations...</div>
      ) : orgs.length === 0 ? (
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-12 text-center">
          <div className="text-4xl mb-3">🎓</div>
          <h3 className="text-lg font-bold text-white mb-2">No Organizations Found</h3>
          <p className="text-sm text-slate-400 max-w-md mx-auto mb-6">
            Register your school, tutoring center, or academic department to create classrooms and license student seats.
          </p>
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm rounded-xl transition"
          >
            Create Your First Organization
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {orgs.map((org) => {
            const orgClasses = classrooms.filter((c) => c.organization === org.id);
            return (
              <div
                key={org.id}
                className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 text-white space-y-6"
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800 pb-4">
                  <div>
                    <h2 className="text-xl font-bold text-white flex items-center gap-2">
                      <span>🏛️</span>
                      <span>{org.name}</span>
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      Billing Contact: <span className="text-slate-300">{org.billing_contact_email}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <Link
                      to={`/org/${org.id}/seats`}
                      className="text-xs px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl transition"
                    >
                      🎟️ Seat Licenses ({org.license_seats})
                    </Link>
                    <Link
                      to={`/org/${org.id}/members`}
                      className="text-xs px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl transition"
                    >
                      👥 Staff & Teachers
                    </Link>
                  </div>
                </div>

                {/* Classrooms Section */}
                <div>
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
                      Active Classrooms ({orgClasses.length})
                    </h3>
                  </div>

                  {orgClasses.length === 0 ? (
                    <div className="p-6 bg-slate-800/40 rounded-xl border border-slate-800 text-center text-sm text-slate-400">
                      No classrooms created yet for this organization.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {orgClasses.map((cls) => (
                        <Link
                          key={cls.id}
                          to={`/org/classes/${cls.id}`}
                          className="bg-slate-800/60 hover:bg-slate-800 border border-slate-700/60 p-4 rounded-xl transition group block"
                        >
                          <div className="flex justify-between items-start">
                            <h4 className="font-bold text-white group-hover:text-indigo-400 transition">
                              {cls.name}
                            </h4>
                            <span className="text-xs font-mono bg-indigo-950 text-indigo-300 border border-indigo-800 px-2 py-0.5 rounded">
                              {cls.code}
                            </span>
                          </div>
                          <div className="text-xs text-slate-400 mt-2">
                            Subject: {cls.subject || 'General'}
                          </div>
                          <div className="flex justify-between text-xs text-slate-500 mt-4 pt-2 border-t border-slate-700/40">
                            <span>{cls.student_count || 0} students enrolled</span>
                            <span className="text-indigo-400 group-hover:underline">Open Cockpit →</span>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Org Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <form
            onSubmit={handleCreateOrg}
            className="bg-slate-900 border border-slate-700 rounded-2xl max-w-md w-full p-6 text-white space-y-4"
          >
            <h3 className="text-lg font-bold">Register Institution</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Institution Name</label>
              <input
                type="text"
                required
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
                placeholder="e.g. Dhaka Science College"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Billing Contact Email</label>
              <input
                type="email"
                required
                value={newOrgEmail}
                onChange={(e) => setNewOrgEmail(e.target.value)}
                placeholder="billing@school.edu.bd"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-2 text-white"
              />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 text-xs text-slate-400"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs rounded-xl"
              >
                Create Organization
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
