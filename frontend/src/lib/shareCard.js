/**
 * FocusMate AI - Pure Canvas Share Card Generator
 * Produces high-resolution 1080x1920 (Story) and 1080x1080 (Square) PNGs entirely in-browser.
 * Zero camera frames, zero face meshes, zero biometric data.
 */

const MOTIVATIONAL_LINES_BN = [
  'মনোযোগ ও নিয়মানুবর্তিতার এক চমৎকার দিন!',
  'লক্ষ্যের পথে আরও একধাপ দৃঢ় অগ্রগতি।',
  'গভীর মনোযোগে গড়ে উঠছে আগামীর সাফল্য।',
  'ক্লান্তি জয় করে বিজয়ী হলো অধ্যবসায়।',
  'প্রতিটি ফোকাসড মিনিট ভবিষ্যতের শ্রেষ্ঠ বিনিয়োগ।',
];

const MOTIVATIONAL_LINES_EN = [
  'Consistency builds mastery, one block at a time.',
  'Unlocking deep cognitive potential.',
  'Focused, alert, and moving toward excellence.',
  'Great minds master their own attention.',
  'Dedicated study today, extraordinary results tomorrow.',
];

function formatTimeDisplay(seconds) {
  const m = Math.round(seconds / 60);
  const h = Math.floor(m / 60);
  const remM = m % 60;
  if (h > 0) return `${h}h ${remM}m`;
  return `${remM}m`;
}

export async function ensureFontsLoaded() {
  if (typeof document === 'undefined' || !document.fonts) return;
  try {
    await Promise.all([
      document.fonts.load('bold 48px Orbitron'),
      document.fonts.load('600 24px Inter'),
      document.fonts.load('500 24px "Hind Siliguri", sans-serif'),
    ]);
  } catch (err) {
    // Font loading fallback
  }
}

export async function renderShareCardCanvas({
  format = 'square', // 'square' (1080x1080) | 'story' (1080x1920)
  period = 'today', // 'session' | 'today' | 'week'
  focusScore = 85.0,
  totalSeconds = 5400,
  streak = 7,
  level = 10,
  topBadge = 'DEEP_FOCUS',
  studentName = '',
  includeName = false,
  language = 'bn',
}) {
  await ensureFontsLoaded();

  const width = 1080;
  const height = format === 'story' ? 1920 : 1080;

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // 1. Cyber Dark Background
  const bgGrad = ctx.createRadialGradient(
    width / 2,
    height * 0.35,
    50,
    width / 2,
    height / 2,
    height * 0.75
  );
  bgGrad.addColorStop(0, '#0f172a');
  bgGrad.addColorStop(0.5, '#070b18');
  bgGrad.addColorStop(1, '#03050c');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, width, height);

  // Glowing Cyber Grid lines (subtle)
  ctx.strokeStyle = 'rgba(34, 211, 238, 0.04)';
  ctx.lineWidth = 1;
  const gridStep = 80;
  for (let x = 0; x < width; x += gridStep) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += gridStep) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  // Header Brand Logo
  ctx.fillStyle = '#22d3ee';
  ctx.font = '900 36px Orbitron, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FOCUSMATE AI', width / 2, format === 'story' ? 180 : 100);

  ctx.fillStyle = '#94a3b8';
  ctx.font = '500 18px Inter, sans-serif';
  ctx.fillText('AI STUDY MATE & COGNITIVE TELEMETRY', width / 2, format === 'story' ? 220 : 135);

  // Student Identity
  const displayName = includeName && studentName
    ? studentName
    : language === 'bn' ? 'ফোকাসমেট শিক্ষার্থী' : 'A FocusMate Student';

  ctx.fillStyle = '#f8fafc';
  ctx.font = '700 24px Inter, "Hind Siliguri", sans-serif';
  ctx.fillText(displayName, width / 2, format === 'story' ? 290 : 185);

  // Big Circular Focus Score Ring
  const ringCenterX = width / 2;
  const ringCenterY = format === 'story' ? 620 : 420;
  const ringRadius = format === 'story' ? 200 : 150;

  // Track circle
  ctx.beginPath();
  ctx.arc(ringCenterX, ringCenterY, ringRadius, 0, 2 * Math.PI);
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.8)';
  ctx.lineWidth = 22;
  ctx.stroke();

  // Progress arc
  const arcRatio = Math.min(1.0, Math.max(0.0, focusScore / 100.0));
  const startAngle = -Math.PI / 2;
  const endAngle = startAngle + arcRatio * 2 * Math.PI;

  const scoreGrad = ctx.createLinearGradient(
    ringCenterX - ringRadius,
    ringCenterY,
    ringCenterX + ringRadius,
    ringCenterY
  );
  if (focusScore >= 80) {
    scoreGrad.addColorStop(0, '#10b981');
    scoreGrad.addColorStop(1, '#06b6d4');
  } else if (focusScore >= 60) {
    scoreGrad.addColorStop(0, '#06b6d4');
    scoreGrad.addColorStop(1, '#3b82f6');
  } else {
    scoreGrad.addColorStop(0, '#f59e0b');
    scoreGrad.addColorStop(1, '#f43f5e');
  }

  ctx.beginPath();
  ctx.arc(ringCenterX, ringCenterY, ringRadius, startAngle, endAngle);
  ctx.strokeStyle = scoreGrad;
  ctx.lineWidth = 22;
  ctx.lineCap = 'round';
  ctx.shadowColor = focusScore >= 80 ? 'rgba(16, 185, 129, 0.5)' : 'rgba(6, 182, 212, 0.5)';
  ctx.shadowBlur = 25;
  ctx.stroke();
  ctx.shadowBlur = 0; // Reset shadow

  // Center Score text
  ctx.fillStyle = '#ffffff';
  ctx.font = `900 ${format === 'story' ? '86px' : '72px'} Orbitron, sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(`${focusScore}%`, ringCenterX, ringCenterY + (format === 'story' ? 20 : 15));

  ctx.fillStyle = '#38bdf8';
  ctx.font = 'bold 16px Orbitron, sans-serif';
  ctx.fillText(
    language === 'bn' ? 'ওয়েটেড ফোকাস স্কোর' : 'WEIGHTED FOCUS SCORE',
    ringCenterX,
    ringCenterY + (format === 'story' ? 70 : 55)
  );

  // 3-Metric Hero Row (Study Time, Streak, Level)
  const cardY = format === 'story' ? 980 : 660;
  const cardWidth = 260;
  const cardHeight = format === 'story' ? 150 : 130;
  const spacing = 40;
  const startX = (width - (3 * cardWidth + 2 * spacing)) / 2;

  const metricsData = [
    {
      title: language === 'bn' ? 'পড়ার সময়' : 'STUDY TIME',
      value: formatTimeDisplay(totalSeconds),
      icon: '⏱️',
    },
    {
      title: language === 'bn' ? 'স্ট্রিক' : 'STREAK',
      value: `${streak} ${language === 'bn' ? 'দিন' : 'Days'}`,
      icon: '🔥',
    },
    {
      title: language === 'bn' ? 'লেভেল' : 'LEVEL',
      value: `Lvl ${level}`,
      icon: '⚡',
    },
  ];

  metricsData.forEach((m, idx) => {
    const cx = startX + idx * (cardWidth + spacing);

    // Card Glass Box
    ctx.fillStyle = 'rgba(15, 23, 42, 0.7)';
    ctx.strokeStyle = 'rgba(34, 211, 238, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(cx, cardY, cardWidth, cardHeight, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 13px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(m.title, cx + cardWidth / 2, cardY + 40);

    ctx.fillStyle = '#ffffff';
    ctx.font = '800 28px Orbitron, sans-serif';
    ctx.fillText(`${m.icon} ${m.value}`, cx + cardWidth / 2, cardY + 88);
  });

  // Top Badge Spotlight
  if (topBadge) {
    const badgeY = format === 'story' ? 1220 : 830;
    ctx.fillStyle = 'rgba(16, 185, 129, 0.1)';
    ctx.strokeStyle = 'rgba(16, 185, 129, 0.3)';
    ctx.beginPath();
    ctx.roundRect(width / 2 - 240, badgeY, 480, 70, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#10b981';
    ctx.font = 'bold 16px Inter, "Hind Siliguri", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🏆 শীর্ষ অর্জন: ${topBadge}`, width / 2, badgeY + 42);
  }

  // Motivational Quote
  const lines = language === 'bn' ? MOTIVATIONAL_LINES_BN : MOTIVATIONAL_LINES_EN;
  const quote = lines[Math.floor(Math.random() * lines.length)];
  const quoteY = format === 'story' ? 1480 : 940;

  ctx.fillStyle = '#cbd5e1';
  ctx.font = 'italic 500 20px "Hind Siliguri", Inter, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`“${quote}”`, width / 2, quoteY);

  // Footer Tagline & Watermark
  const footerY = format === 'story' ? 1800 : 1030;
  ctx.fillStyle = '#64748b';
  ctx.font = '500 14px Inter, sans-serif';
  ctx.fillText('Your AI study mate that keeps you awake and focused.', width / 2, footerY);

  return canvas;
}

export async function exportShareCardBlob(params) {
  const canvas = await renderShareCardCanvas(params);
  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png');
  });
}

export async function shareOrDownloadCard(params) {
  const blob = await exportShareCardBlob(params);
  if (!blob) return;

  const filename = `focusmate-${params.period || 'study'}-${Date.now()}.png`;
  const file = new File([blob], filename, { type: 'image/png' });

  if (typeof navigator !== 'undefined' && navigator.canShare && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({
        title: 'FocusMate AI Study Achievement',
        text: 'Keeping my study sessions awake and focused with FocusMate AI! 🧠⚡',
        files: [file],
      });
      return { shared: true };
    } catch (err) {
      if (err.name === 'AbortError') return { shared: false, cancelled: true };
    }
  }

  // Fallback: download via anchor
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return { shared: false, downloaded: true };
}
