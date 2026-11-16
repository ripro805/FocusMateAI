/**
 * FocusMate AI - useCamera Hook
 * Handles webcam stream lifecycle, dual-tier hardware fallback, and error mapping.
 */

import { useState, useRef, useCallback, useEffect } from 'react';
import { CAMERA_CONFIG } from '../lib/constants.js';

export function useCamera() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [isActive, setIsActive] = useState(false);
  const [error, setError] = useState(null);

  /**
   * Stop all active video tracks and release hardware camera.
   */
  const stop = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch (e) {
          // Ignore track stop errors
        }
      });
      streamRef.current = null;
    }

    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }

    setIsActive(false);
  }, []);

  /**
   * Request camera permission and start video feed with automatic fallback.
   * @returns {Promise<boolean>} Success boolean
   */
  const start = useCallback(async () => {
    stop();
    setError(null);

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError({
        code: 'UNSUPPORTED',
        title: 'Camera Unsupported',
        message: 'Your browser or current protocol does not support webcam media access. Ensure HTTPS or localhost is used.',
      });
      return false;
    }

    let stream = null;

    // Attempt 1: Ideal 640x480 resolution & user-facing mode
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: CAMERA_CONFIG.width },
          height: { ideal: CAMERA_CONFIG.height },
          facingMode: CAMERA_CONFIG.facingMode,
        },
        audio: false,
      });
    } catch (idealErr) {
      console.warn('Ideal camera constraints failed, attempting fallback to universal video...', idealErr);
      // Attempt 2: Resilient fallback to basic { video: true } for maximum device compatibility
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
      } catch (fallbackErr) {
        let code = 'UNKNOWN';
        let title = 'Camera Access Alert';
        let message = 'Unable to connect to your webcam.';

        if (fallbackErr.name === 'NotAllowedError' || fallbackErr.name === 'PermissionDeniedError') {
          code = 'PERMISSION_DENIED';
          title = 'Camera Permission Denied';
          message = 'Please allow camera access in your browser address bar (click the lock/tune icon) to enable real-time attention detection.';
        } else if (fallbackErr.name === 'NotFoundError' || fallbackErr.name === 'DevicesNotFoundError') {
          code = 'NOT_FOUND';
          title = 'No Camera Detected';
          message = 'No video capture device was found. Please ensure your webcam is plugged in and recognized by your system.';
        } else if (fallbackErr.name === 'NotReadableError' || fallbackErr.name === 'TrackStartError') {
          code = 'IN_USE';
          title = 'Camera Busy / In Use';
          message = 'Your webcam appears to be occupied by another application (e.g., Zoom, Teams, Google Meet, or another browser tab).';
        } else if (fallbackErr.name === 'OverconstrainedError') {
          code = 'OVERCONSTRAINED';
          title = 'Camera Constraint Error';
          message = 'The requested video resolution is not supported by your camera hardware.';
        } else {
          message = fallbackErr.message || message;
        }

        setError({ code, title, message });
        setIsActive(false);
        return false;
      }
    }

    streamRef.current = stream;

    // Attach stream to video element and initiate playback safely
    if (videoRef.current) {
      const video = videoRef.current;
      video.srcObject = stream;
      try {
        await video.play();
      } catch (playErr) {
        console.warn('video.play() was deferred by browser autoplay policy:', playErr);
      }
    }

    setIsActive(true);
    return true;
  }, [stop]);

  // Ensure camera hardware is released when component unmounts
  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  return {
    videoRef,
    start,
    stop,
    isActive,
    error,
    clearError: () => setError(null),
  };
}
