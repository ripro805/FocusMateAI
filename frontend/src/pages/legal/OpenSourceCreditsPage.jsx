import React from 'react';
import { Link } from 'react-router-dom';

export default function OpenSourceCreditsPage() {
  const libraries = [
    { name: '@mediapipe/tasks-vision', license: 'Apache-2.0', purpose: 'On-device Face Landmarker & Iris Mesh detection' },
    { name: 'React & React DOM', license: 'MIT', purpose: 'User interface components and virtual DOM runtime' },
    { name: 'Django & Django REST Framework', license: 'BSD-3-Clause', purpose: 'Backend API, authentication, and object-relational mapping' },
    { name: 'Framer Motion', license: 'MIT', purpose: 'Fluid UI transitions and alert overlay physics' },
    { name: 'Tailwind CSS', license: 'MIT', purpose: 'Utility-first styling and theme tokens' },
    { name: 'Recharts', license: 'MIT', purpose: 'SVG-based analytics charts and focus trends' },
    { name: 'KaTeX', license: 'MIT', purpose: 'Fast mathematical formula rendering' },
    { name: 'WhiteNoise', license: 'MIT', purpose: 'Efficient static file serving for Python web apps' },
    { name: 'SimpleJWT', license: 'MIT', purpose: 'Cryptographically signed JSON Web Tokens and token rotation' },
  ];

  return (
    <div className="min-h-screen bg-[#05060f] text-slate-100 flex flex-col font-sans">
      <header className="border-b border-cyan-500/10 bg-slate-950/80 backdrop-blur-md px-6 py-4">
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-cyan-400 font-bold hover:text-cyan-300">
            <span>←</span>
            <span>Back to Home</span>
          </Link>
          <span className="text-xs font-mono text-cyan-400">OPEN SOURCE LICENSES</span>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-6 py-12 flex-1 text-sm text-slate-300 space-y-6 leading-relaxed">
        <h1 className="text-3xl font-extrabold text-white mb-2">Open Source Credits & Licenses</h1>
        <p className="text-slate-400 text-xs mb-8">
          FocusMate AI is proudly built upon the foundational work of the open source community.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {libraries.map((lib, idx) => (
            <div key={idx} className="p-4 rounded-xl bg-slate-900 border border-slate-800 space-y-1">
              <div className="flex items-center justify-between">
                <span className="font-bold text-white font-mono text-xs">{lib.name}</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-cyan-950 border border-cyan-500/30 text-cyan-300">
                  {lib.license}
                </span>
              </div>
              <p className="text-xs text-slate-400">{lib.purpose}</p>
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}
