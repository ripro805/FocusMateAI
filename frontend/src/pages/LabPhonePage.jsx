import React, { useState, useRef, useEffect } from 'react';
import { Navigate } from 'react-router-dom';
import { PhoneDetector } from '../lib/phone/phoneDetector';
import { PhoneTracker } from '../lib/phone/tracker';
import { PhoneUsage } from '../lib/phone/usage';
import { AdaptiveRateController } from '../lib/phone/adaptiveRate';
import {
  SCORE_THRESHOLD,
  MAX_RESULTS,
  TARGET_CADENCE_HZ,
  IN_USE_CONF_THRESHOLD,
  IN_USE_BOX_MOTION_PX,
} from '../lib/phone/constants';

export function LabPhonePage() {
  if (!import.meta.env.DEV) {
    return <Navigate to="/app" replace />;
  }

  const videoRef = useRef(null);
  const [isRunning, setIsRunning] = useState(false);
  const [fps, setFps] = useState(0);
  const [inferenceMs, setInferenceMs] = useState(0);
  const [detections, setDetections] = useState([]);
  const [usageStatus, setUsageStatus] = useState({ state: 'none', confidence: 0, reasons: [] });
  const [traces, setTraces] = useState([]);

  // Live tuning sliders
  const [scoreThresh, setScoreThresh] = useState(SCORE_THRESHOLD);
  const [inUseConf, setInUseConf] = useState(IN_USE_CONF_THRESHOLD);
  const [motionPx, setMotionPx] = useState(IN_USE_BOX_MOTION_PX);

  const detectorRef = useRef(null);
  const trackerRef = useRef(new PhoneTracker());
  const usageRef = useRef(new PhoneUsage());
  const rateRef = useRef(new AdaptiveRateController());
  const animFrameRef = useRef(null);
  const lastTimeRef = useRef(performance.now());
  const framesCountRef = useRef(0);

  useEffect(() => {
    detectorRef.current = new PhoneDetector();
    detectorRef.current.load().catch((e) => console.error('Failed to load phone detector in lab:', e));

    return () => {
      detectorRef.current?.dispose();
    };
  }, []);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480 },
        audio: false,
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setIsRunning(true);
      }
    } catch (err) {
      console.error('Camera access failed:', err);
    }
  };

  const stopCamera = () => {
    if (videoRef.current?.srcObject) {
      videoRef.current.srcObject.getTracks().forEach((t) => t.stop());
      videoRef.current.srcObject = null;
    }
    setIsRunning(false);
    if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
  };

  useEffect(() => {
    if (!isRunning) return;

    const loop = () => {
      const now = performance.now();
      framesCountRef.current++;

      if (now - lastTimeRef.current >= 1000) {
        setFps(framesCountRef.current);
        framesCountRef.current = 0;
        lastTimeRef.current = now;
      }

      if (videoRef.current && detectorRef.current?.isReady && rateRef.current.shouldInfer(now)) {
        const frameDims = {
          w: videoRef.current.videoWidth || 640,
          h: videoRef.current.videoHeight || 480,
        };
        const t0 = performance.now();
        detectorRef.current.infer(videoRef.current, now, (dets, inferTime) => {
          const dt = inferTime || performance.now() - t0;
          setInferenceMs(Math.round(dt));
          rateRef.current.recordInference(dt);

          const filtered = dets.filter((d) => d.score >= scoreThresh);
          setDetections(filtered);

          const updatedTracks = trackerRef.current.update(filtered, performance.now(), frameDims);
          const status = usageRef.current.update(updatedTracks, frameDims, null, performance.now());
          setUsageStatus(status);

          // Numeric traces only (no images/frames)
          setTraces((prev) => [
            ...prev.slice(-100),
            {
              ts: Math.round(now),
              state: status.state,
              conf: Math.round(status.confidence * 100) / 100,
              reasons: status.reasons,
              inferMs: Math.round(dt),
            },
          ]);
        });
      }

      animFrameRef.current = requestAnimationFrame(loop);
    };

    animFrameRef.current = requestAnimationFrame(loop);

    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, [isRunning, scoreThresh]);

  const exportTraces = () => {
    const blob = new Blob([JSON.stringify(traces, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `phone-lab-trace-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 p-6 space-y-6">
      <div className="flex justify-between items-center border-b border-white/10 pb-4">
        <div>
          <h1 className="text-xl font-bold font-mono text-amber-400">🔬 Phone Detection Tuning Lab</h1>
          <p className="text-xs text-slate-400">Development and evaluation tool only. Tree-shaken from production.</p>
        </div>
        <div className="flex gap-2">
          {!isRunning ? (
            <button onClick={startCamera} className="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold rounded-lg text-xs font-mono">
              Start Feed
            </button>
          ) : (
            <button onClick={stopCamera} className="px-4 py-2 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-lg text-xs font-mono">
              Stop Feed
            </button>
          )}
          <button onClick={exportTraces} className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-xs font-mono rounded-lg border border-white/10">
            Export Traces JSON
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* Video feed with overlay */}
        <div className="md:col-span-2 relative aspect-[4/3] bg-black rounded-2xl overflow-hidden border border-white/10">
          <video ref={videoRef} className="w-full h-full object-cover scale-x-[-1]" playsInline muted />
          {/* Overlay boxes */}
          <svg className="absolute inset-0 w-full h-full pointer-events-none scale-x-[-1]">
            {detections.map((d, i) => (
              <rect
                key={i}
                x={`${(d.box.x * 100).toFixed(1)}%`}
                y={`${(d.box.y * 100).toFixed(1)}%`}
                width={`${(d.box.w * 100).toFixed(1)}%`}
                height={`${(d.box.h * 100).toFixed(1)}%`}
                fill="rgba(245, 158, 11, 0.2)"
                stroke="#f59e0b"
                strokeWidth="2"
              />
            ))}
          </svg>

          {/* Telemetry overlay */}
          <div className="absolute top-3 left-3 bg-slate-900/80 backdrop-blur border border-white/10 p-2.5 rounded-lg text-xs font-mono space-y-1">
            <div>FPS: <span className="text-emerald-400">{fps}</span></div>
            <div>Inference: <span className="text-amber-400">{inferenceMs} ms</span></div>
            <div>State: <span className="text-cyan-400 uppercase font-bold">{usageStatus.state}</span></div>
            <div>Conf: <span className="text-amber-300">{(usageStatus.confidence * 100).toFixed(1)}%</span></div>
            <div>Reasons: <span className="text-slate-300">{usageStatus.reasons?.join(', ') || 'none'}</span></div>
          </div>
        </div>

        {/* Sliders and tuning */}
        <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5 space-y-5">
          <h3 className="text-sm font-bold font-mono text-white">Live Tuning Sliders</h3>

          <div>
            <div className="flex justify-between text-xs font-mono mb-1">
              <span>Score Threshold</span>
              <span className="text-amber-400">{scoreThresh}</span>
            </div>
            <input
              type="range"
              min="0.1"
              max="0.8"
              step="0.05"
              value={scoreThresh}
              onChange={(e) => setScoreThresh(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-mono mb-1">
              <span>In-Use Confidence</span>
              <span className="text-amber-400">{inUseConf}</span>
            </div>
            <input
              type="range"
              min="0.3"
              max="0.9"
              step="0.05"
              value={inUseConf}
              onChange={(e) => setInUseConf(parseFloat(e.target.value))}
              className="w-full"
            />
          </div>

          <div>
            <div className="flex justify-between text-xs font-mono mb-1">
              <span>Motion Threshold (px/s)</span>
              <span className="text-amber-400">{motionPx} px</span>
            </div>
            <input
              type="range"
              min="5"
              max="50"
              step="5"
              value={motionPx}
              onChange={(e) => setMotionPx(parseInt(e.target.value, 10))}
              className="w-full"
            />
          </div>

          <div className="pt-3 border-t border-white/10">
            <h4 className="text-xs font-bold font-mono text-slate-400 mb-2">Recent 5 Samples</h4>
            <div className="space-y-1 text-[11px] font-mono">
              {traces.slice(-5).map((t, idx) => (
                <div key={idx} className="flex justify-between text-slate-300 bg-slate-800/40 p-1 rounded">
                  <span>{t.state}</span>
                  <span>{t.conf}</span>
                  <span className="text-amber-400">{t.inferMs}ms</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default LabPhonePage;
