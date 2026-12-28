/**
 * FocusMate AI - BackgroundFX Component
 * Cinematic Neural Aurora mesh, interactive cursor spotlight, sweeping ambient light wave,
 * and multi-depth constellation particle canvas. GPU-friendly & respects prefers-reduced-motion.
 */

import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ATTENTION_STATES } from '../lib/constants';
import { useTheme } from '../context/ThemeContext';

export function BackgroundFX({ state = ATTENTION_STATES.IDLE }) {
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: -9999, y: -9999 });
  const [spotlight, setSpotlight] = useState({ x: 50, y: 35 });
  const { activeThemeId } = useTheme();
  const isLightTheme = activeThemeId === 'light_paper' || activeThemeId === 'warm_sepia';

  const stateMeshGlow = {
    [ATTENTION_STATES.IDLE]: 'from-[#061224] via-[#050713] to-[#0d0a24]',
    [ATTENTION_STATES.FOCUSED]: 'from-[#041b1e] via-[#050814] to-[#081b2a]',
    [ATTENTION_STATES.DISTRACTED]: 'from-[#1a1107] via-[#090712] to-[#1a0d16]',
    [ATTENTION_STATES.DROWSY]: 'from-[#1e0812] via-[#090611] to-[#1b0710]',
  }[state] || 'from-[#061224] via-[#050713] to-[#0d0a24]';

  const orbPrimaryColor = {
    [ATTENTION_STATES.IDLE]: 'bg-cyan-500/20',
    [ATTENTION_STATES.FOCUSED]: 'bg-emerald-500/22',
    [ATTENTION_STATES.DISTRACTED]: 'bg-amber-500/18',
    [ATTENTION_STATES.DROWSY]: 'bg-rose-500/20',
  }[state] || 'bg-cyan-500/20';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) return;

    const ctx = canvas.getContext('2d');
    let animationId = null;

    const resize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const onMouseMove = (e) => {
      mouseRef.current = { x: e.clientX, y: e.clientY };
      setSpotlight({
        x: Math.round((e.clientX / Math.max(1, window.innerWidth)) * 100),
        y: Math.round((e.clientY / Math.max(1, window.innerHeight)) * 100),
      });
    };
    window.addEventListener('mousemove', onMouseMove, { passive: true });

    const particleCount = 44;
    const particles = Array.from({ length: particleCount }, () => {
      const depth = Math.random() * 0.7 + 0.3;
      return {
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        depth,
        radius: (Math.random() * 1.8 + 0.7) * depth,
        vx: (Math.random() - 0.5) * 0.36 * depth,
        vy: (Math.random() - 0.5) * 0.36 * depth,
        alpha: (Math.random() * 0.45 + 0.2) * depth,
        hue: Math.random() > 0.4 ? 190 : 248,
      };
    });

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        // Subtle magnetic attraction/ripple near cursor
        const mdx = mouseRef.current.x - p.x;
        const mdy = mouseRef.current.y - p.y;
        const mDist = Math.hypot(mdx, mdy);
        if (mDist > 20 && mDist < 180) {
          p.x += (mdx / mDist) * 0.18 * p.depth;
          p.y += (mdy / mDist) * 0.18 * p.depth;
        }

        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const dist = Math.hypot(dx, dy);
          if (dist < 145) {
            const lineAlpha = (1 - dist / 145) * (isLightTheme ? 0.08 : 0.18);
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.strokeStyle = `hsla(195, 92%, 65%, ${lineAlpha})`;
            ctx.lineWidth = 0.75;
            ctx.stroke();
          }
        }

        const boost = mDist < 180 ? (1 - mDist / 180) * 0.55 : 0;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius + boost * 1.6, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 90%, 70%, ${Math.min(0.95, p.alpha + boost)})`;
        ctx.shadowBlur = 12;
        ctx.shadowColor = `hsla(${p.hue}, 90%, 65%, 0.5)`;
        ctx.fill();
      }

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMouseMove);
      if (animationId) cancelAnimationFrame(animationId);
    };
  }, [isLightTheme]);

  if (activeThemeId === 'low_power_mono') {
    return <div className="fixed inset-0 pointer-events-none z-0 bg-black" />;
  }

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {/* Multi-tone atmospheric gradient mesh */}
      {!isLightTheme && (
        <div
          className={`absolute inset-0 bg-gradient-to-br ${stateMeshGlow} transition-colors duration-1000 ease-in-out`}
        />
      )}

      {/* Interactive Cursor Spotlight */}
      {!isLightTheme && (
        <div
          className="absolute inset-0 transition-opacity duration-500"
          style={{
            background: `radial-gradient(620px circle at ${spotlight.x}% ${spotlight.y}%, rgba(34, 211, 238, 0.085), transparent 65%)`,
          }}
        />
      )}

      {/* Soft Dot-Matrix + Radial Vignette */}
      <div
        className={`absolute inset-0 ${isLightTheme ? 'opacity-20' : 'opacity-35'}`}
        style={{
          backgroundImage: 'radial-gradient(rgba(56, 189, 248, 0.28) 1px, transparent 1px)',
          backgroundSize: '26px 26px',
          maskImage: 'radial-gradient(ellipse 85% 75% at 50% 40%, black 35%, transparent 100%)',
          WebkitMaskImage: 'radial-gradient(ellipse 85% 75% at 50% 40%, black 35%, transparent 100%)',
        }}
      />

      {/* Animated Floating Aurora Nebulae */}
      <motion.div
        animate={{ x: [0, 45, -20, 0], y: [0, -30, 25, 0], scale: [1, 1.1, 0.96, 1] }}
        transition={{ duration: 18, repeat: Infinity, ease: 'easeInOut' }}
        className={`absolute -top-36 -left-24 w-[620px] h-[540px] ${orbPrimaryColor} blur-[140px] rounded-full transition-colors duration-1000`}
      />
      <motion.div
        animate={{ x: [0, -40, 25, 0], y: [0, 35, -20, 0], scale: [1, 1.08, 0.94, 1] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -bottom-40 -right-24 w-[600px] h-[520px] bg-indigo-500/18 blur-[145px] rounded-full"
      />
      <motion.div
        animate={{ opacity: [0.35, 0.65, 0.35], scale: [0.95, 1.06, 0.95] }}
        transition={{ duration: 12, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[740px] h-[420px] bg-sky-500/8 blur-[135px] rounded-full"
      />

      {/* Subtle Sweeping Ambient Light Beam */}
      {!isLightTheme && (
        <motion.div
          animate={{ y: ['-25%', '125%'] }}
          transition={{ duration: 14, repeat: Infinity, ease: 'linear' }}
          className="absolute inset-x-0 h-40 bg-gradient-to-b from-transparent via-cyan-400/[0.035] to-transparent"
        />
      )}

      {/* Interactive Constellation Particle Canvas */}
      <canvas ref={canvasRef} className={`absolute inset-0 w-full h-full ${isLightTheme ? 'opacity-35' : 'opacity-85'}`} />
    </div>
  );
}
