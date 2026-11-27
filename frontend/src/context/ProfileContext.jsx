import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useAuth } from './AuthContext';
import { setActiveProfileHeaderId } from '../api/client';
import {
  listStudentProfiles,
  createStudentProfile,
  updateStudentProfile,
  deleteStudentProfile,
  activateStudentProfile,
} from '../api/profiles';

const ProfileContext = createContext(null);

export function ProfileProvider({ children }) {
  const { isAuthenticated, user } = useAuth();
  const [profiles, setProfiles] = useState([]);
  const [activeProfileId, setActiveProfileId] = useState(null);
  const [profileEpoch, setProfileEpoch] = useState(0);
  const [loading, setLoading] = useState(false);

  const loadProfiles = useCallback(async () => {
    if (!isAuthenticated) {
      setProfiles([]);
      setActiveProfileId(null);
      setActiveProfileHeaderId(null);
      return;
    }
    setLoading(true);
    try {
      const res = await listStudentProfiles();
      setProfiles(res.profiles || []);
      setActiveProfileId(res.active_profile_id || null);
      setActiveProfileHeaderId(res.active_profile_id || null);
    } catch {
      // ignore
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated, user?.id]);

  useEffect(() => {
    loadProfiles();
  }, [loadProfiles]);

  const activeProfile = profiles.find((p) => p.id === activeProfileId) || profiles[0] || null;

  const switchProfile = useCallback(async (profileId) => {
    const res = await activateStudentProfile(profileId);
    setActiveProfileId(res.active_profile_id);
    setActiveProfileHeaderId(res.active_profile_id);
    // Increment epoch to force clean remount / clear stale cached views
    setProfileEpoch((e) => e + 1);
    await loadProfiles();
    return res.profile;
  }, [loadProfiles]);

  const addProfile = useCallback(async (data) => {
    const created = await createStudentProfile(data);
    await loadProfiles();
    return created;
  }, [loadProfiles]);

  const editProfile = useCallback(async (profileId, data) => {
    const updated = await updateStudentProfile(profileId, data);
    await loadProfiles();
    return updated;
  }, [loadProfiles]);

  const removeProfile = useCallback(async (profileId) => {
    await deleteStudentProfile(profileId);
    setProfileEpoch((e) => e + 1);
    await loadProfiles();
  }, [loadProfiles]);

  return (
    <ProfileContext.Provider
      value={{
        profiles,
        activeProfile,
        activeProfileId,
        profileEpoch,
        loading,
        loadProfiles,
        switchProfile,
        addProfile,
        editProfile,
        removeProfile,
      }}
    >
      {children}
    </ProfileContext.Provider>
  );
}

export function useStudentProfiles() {
  const ctx = useContext(ProfileContext);
  if (!ctx) {
    throw new Error('useStudentProfiles must be used within ProfileProvider');
  }
  return ctx;
}
