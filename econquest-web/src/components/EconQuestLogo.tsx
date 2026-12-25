import React from 'react';

interface LogoProps {
  compact?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function EconQuestLogo({ compact = false, size = 'md' }: LogoProps) {
  const iconSize = size === 'sm' ? 32 : size === 'lg' ? 48 : 38;
  const titleCls = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-2xl' : 'text-lg';

  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 64 64"
        className="shrink-0 drop-shadow-xs"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="eqBrandGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#059669" />
            <stop offset="55%" stopColor="#0D9488" />
            <stop offset="100%" stopColor="#2563EB" />
          </linearGradient>
          <linearGradient id="eqGoldGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FDE047" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
        </defs>
        <rect x="2" y="2" width="60" height="60" rx="16" fill="url(#eqBrandGrad)" />
        {/* Curva de demanda/equilíbrio sutil */}
        <path
          d="M15 22 L49 44"
          fill="none"
          stroke="#A7F3D0"
          strokeOpacity="0.45"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="4 4"
        />
        {/* Trajetória ascendente de crescimento & equilíbrio */}
        <path
          d="M15 44 L27 32 L35 37 L48 20"
          fill="none"
          stroke="#FFFFFF"
          strokeWidth="4.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {/* Ponta da seta */}
        <polygon points="49,15 53,24 43,22" fill="#FFFFFF" />
        {/* Ponto de Equilíbrio Dourado */}
        <circle cx="33.5" cy="34.5" r="5" fill="url(#eqGoldGrad)" stroke="#FFFFFF" strokeWidth="2" />
      </svg>

      {!compact && (
        <div className="min-w-0 leading-tight">
          <div className={`font-display font-black tracking-tight ${titleCls}`}>
            <span className="bg-gradient-to-r from-emerald-600 via-teal-600 to-blue-600 bg-clip-text text-transparent dark:from-emerald-400 dark:via-teal-300 dark:to-sky-400">
              Econ
            </span>
            <span className="text-slate-900 dark:text-white">Quest</span>
          </div>
          <div className="truncate text-[10px] font-bold tracking-wider text-slate-500 uppercase dark:text-slate-400">
            Faculdade Portátil · PhD &amp; CFO
          </div>
        </div>
      )}
    </div>
  );
}
