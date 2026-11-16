/**
 * FocusMate AI - BackgroundFX Component
 * Sci-Fi cyber-grid, ambient dynamic gradient mesh, and lightweight floating canvas particles.
 * GPU-friendly and fully respects prefers-reduced-motion.
 */

import React, { useEffect, useRef } from 'react';
import { ATTENTION_STATES } from '../lib/constants';

export function BackgroundFX({ state = ATTENTION_STATES.IDLE }) {
  const canvasRef = useRef(null);

  // Atmospheric ambient glow color mapping based on system state
  const stateMeshGlow = {
    [ATTENTION_STATES.IDLE]: 'from-cyan-900/10 via-violet-950/20 to-slate-950',
    [ATTENTION_STATES.FOCUSED]: 'from-emerald-950/25 via-cyan-950/20 to-slate-950',
    [ATTENTION_STATES.DISTRACTED]: 'from-amber-950/25 via-orange-950/20 to-slate-950',
    [ATTENTION_STATES.DROWSY]: 'from-rose-950/30 via-red-950/25 to-slate-950',
  }[state] || 'from-cyan-900/10 via-violet-950/20 to-slate-950';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Check prefers-reduced-motion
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

    // Subtle floating particles
    const particleCount = 28;
    const particles = Array.from({ length: particleCount }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      radius: Math.random() * 1.8 + 0.6,
      vx: (Math.random() - 0.5) * 0.35,
      vy: (Math.random() - 0.5) * 0.35,
      alpha: Math.random() * 0.45 + 0.15,
      hue: Math.random() > 0.5 ? 188 : 265, // Cyan & Violet
    }));

    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0) p.x = canvas.width;
        if (p.x > canvas.width) p.x = 0;
        if (p.y < 0) p.y = canvas.height;
        if (p.y > canvas.height) p.y = 0;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${p.hue}, 85%, 65%, ${p.alpha})`;
        ctx.shadowBlur = 8;
        ctx.shadowColor = `hsla(${p.hue}, 85%, 65%, 0.5)`;
        ctx.fill();
      }

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', resize);
      if (animationId) cancelAnimationFrame(animationId);
    };
  }, []);

  return (
    <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
      {/* Dynamic atmospheric gradient mesh */}
      <div
        className={`absolute inset-0 bg-gradient-to-tr ${stateMeshGlow} transition-colors duration-1000 ease-in-out`}
      />

      {/* Cyber Grid pattern */}
      <div className="absolute inset-0 cyber-grid opacity-60" />

      {/* Radial spotlight glow behind central dashboard */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[500px] bg-cyan-500/5 blur-[120px] rounded-full pointer-events-none" />

      {/* Floating Star/Particle Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full opacity-70" />
    </div>
  );
}
