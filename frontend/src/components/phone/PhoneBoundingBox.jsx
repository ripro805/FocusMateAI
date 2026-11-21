import React from 'react';

/**
 * PhoneBoundingBox
 * Draws bounding box overlay over the video in CameraHUD.
 * If privacyMode is true, draws an abstract phone icon at the center of the box instead of outlining pixels.
 *
 * Props:
 *   tracks - Array<{id, box:{x,y,w,h}, emaConf, isVisible}>
 *   privacyMode - boolean
 */
export function PhoneBoundingBox({ tracks = [], privacyMode = false }) {
  const visibleTracks = tracks.filter((t) => t.isVisible);
  if (visibleTracks.length === 0) return null;

  return (
    <svg className="absolute inset-0 w-full h-full pointer-events-none z-15 scale-x-[-1]">
      {visibleTracks.map((tr) => {
        const { x, y, w, h } = tr.box;
        const pctX = `${(x * 100).toFixed(2)}%`;
        const pctY = `${(y * 100).toFixed(2)}%`;
        const pctW = `${(w * 100).toFixed(2)}%`;
        const pctH = `${(h * 100).toFixed(2)}%`;

        if (privacyMode) {
          const cx = `${((x + w / 2) * 100).toFixed(2)}%`;
          const cy = `${((y + h / 2) * 100).toFixed(2)}%`;
          return (
            <g key={tr.id}>
              <circle cx={cx} cy={cy} r="16" fill="rgba(249, 115, 22, 0.2)" stroke="rgba(249, 115, 22, 0.8)" strokeWidth="2" strokeDasharray="3 3" />
              <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central" fontSize="14" fill="#fb923c">
                📱
              </text>
            </g>
          );
        }

        return (
          <g key={tr.id}>
            <rect
              x={pctX}
              y={pctY}
              width={pctW}
              height={pctH}
              fill="rgba(249, 115, 22, 0.12)"
              stroke="#f97316"
              strokeWidth="2"
              strokeDasharray="4 2"
              rx="6"
            />
            <rect
              x={pctX}
              y={`calc(${pctY} - 18px)`}
              width="80"
              height="16"
              fill="rgba(249, 115, 22, 0.85)"
              rx="3"
            />
            <text
              x={`calc(${pctX} + 4px)`}
              y={`calc(${pctY} - 6px)`}
              fill="#ffffff"
              fontSize="10"
              fontFamily="monospace"
              fontWeight="bold"
            >
              PHONE {Math.round((tr.emaConf || 0) * 100)}%
            </text>
          </g>
        );
      })}
    </svg>
  );
}

export default PhoneBoundingBox;
