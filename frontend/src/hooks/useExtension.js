/**
 * FocusMate AI - useExtension Hook
 * React hook to interact with the FocusMate companion browser extension.
 */

import { useState, useEffect, useCallback } from 'react';
import { extensionBridge } from '../lib/extension/bridge.js';
import { EXTENSION_STATUS } from '../lib/extension/constants.js';

export function useExtension() {
  const [status, setStatus] = useState(extensionBridge.status);
  const [live, setLive] = useState(null);
  const [version, setVersion] = useState(null);

  const check = useCallback(async () => {
    const res = await extensionBridge.checkInstalled();
    setStatus(extensionBridge.status);
    if (res.installed && res.version) {
      setVersion(res.version);
    }
  }, []);

  useEffect(() => {
    check();

    const unsubscribe = extensionBridge.subscribe((data) => {
      setLive(data);
      if (data?.activeSession) {
        setStatus(data.paused ? EXTENSION_STATUS.PAUSED : EXTENSION_STATUS.TRACKING);
      }
    });

    return () => {
      unsubscribe();
    };
  }, [check]);

  const allowDomain = useCallback(async (domain) => {
    return extensionBridge.allowDomain(domain);
  }, []);

  const setExtensionId = useCallback((id) => {
    extensionBridge.setExtensionId(id);
    check();
  }, [check]);

  return {
    isInstalled: status !== EXTENSION_STATUS.NOT_INSTALLED,
    isConnected: status === EXTENSION_STATUS.CONNECTED || status === EXTENSION_STATUS.TRACKING || status === EXTENSION_STATUS.PAUSED,
    isTracking: status === EXTENSION_STATUS.TRACKING,
    status,
    version,
    live,
    currentCategory: live?.category || 'neutral',
    summary: live?.summary || null,
    checkInstalled: check,
    allowDomain,
    setExtensionId,
  };
}
