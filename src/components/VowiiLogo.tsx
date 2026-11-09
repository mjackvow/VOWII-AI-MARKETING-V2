import React from 'react';

interface VowiiLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  className?: string;
}

export function VowiiLogo({ size = 'md', showText = true, className = '' }: VowiiLogoProps) {
  // Dimension mapping
  const sizeMap = {
    sm: { icon: 'w-7 h-7', text: 'text-base', sub: 'text-[8px]', gap: 'gap-2' },
    md: { icon: 'w-9 h-9', text: 'text-lg', sub: 'text-[9px]', gap: 'gap-2.5' },
    lg: { icon: 'w-12 h-12', text: 'text-2xl', sub: 'text-[11px]', gap: 'gap-3' },
    xl: { icon: 'w-16 h-16', text: 'text-3xl', sub: 'text-xs', gap: 'gap-4' },
  };

  const { icon, text, sub, gap } = sizeMap[size];

  return (
    <div className={`inline-flex items-center ${gap} ${className} select-none`}>
      {/* Official AI Brain Icon (with megaphone, target, gear-nodes, and growth chart) */}
      <div className={`relative ${icon} shrink-0`}>
        <svg
          viewBox="0 0 100 100"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="w-full h-full drop-shadow-[0_0_12px_rgba(56,189,248,0.35)]"
        >
          <defs>
            <linearGradient id="vowiiBrainGrad" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#60a5fa" />
              <stop offset="50%" stopColor="#38bdf8" />
              <stop offset="100%" stopColor="#2563eb" />
            </linearGradient>
            <linearGradient id="vowiiGlow" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#93c5fd" />
              <stop offset="100%" stopColor="#38bdf8" />
            </linearGradient>
          </defs>

          {/* Outer Brain Lateral Hemisphere Silhouette */}
          <path
            d="M 50,15 
               C 62,14 74,18 82,27 
               C 89,35 91,46 89,57 
               C 87,64 82,71 74,75 
               C 70,77 65,78 61,81 
               C 58,84 57,91 55,94 
               C 53,92 51,87 50,83 
               C 47,81 44,81 41,81 
               C 36,81 31,78 28,74 
               C 22,72 17,67 15,61 
               C 12,52 12,41 16,32 
               C 21,21 32,15 44,14 
               Z"
            stroke="url(#vowiiBrainGrad)"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="transition-all"
          />

          {/* Brain Convolutions (Gyri & Sulci Internal Creases) */}
          <path
            d="M 32,18 C 36,24 38,32 35,38 C 33,42 27,45 22,44 C 18,43 14,48 16,53"
            stroke="url(#vowiiBrainGrad)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M 48,15 C 49,23 48,32 52,38 C 55,42 61,43 65,40"
            stroke="url(#vowiiBrainGrad)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M 68,19 C 71,26 69,34 73,40 C 77,44 84,45 88,48"
            stroke="url(#vowiiBrainGrad)"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M 28,52 C 34,55 38,62 37,68 C 36,73 31,77 26,76"
            stroke="url(#vowiiBrainGrad)"
            strokeWidth="2"
            strokeLinecap="round"
          />

          {/* Cerebellum Ridge Lines (Bottom-Right) */}
          <path
            d="M 58,81 C 65,80 73,76 77,70"
            stroke="url(#vowiiBrainGrad)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M 57,85 C 63,85 70,81 74,76"
            stroke="url(#vowiiBrainGrad)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <path
            d="M 55,89 C 60,89 66,86 70,81"
            stroke="url(#vowiiBrainGrad)"
            strokeWidth="1.8"
            strokeLinecap="round"
          />

          {/* --- ICON 1: MEGAPHONE (Upper-Left lobe - marketing / reach) --- */}
          <g transform="translate(23, 26) scale(0.65)">
            <path
              d="M 2,10 L 6,10 L 14,4 L 14,20 L 6,14 L 2,14 Z"
              fill="white"
              stroke="#60a5fa"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <path
              d="M 16,8 C 18,10 18,14 16,16"
              stroke="#38bdf8"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
            <path
              d="M 19,6 C 22,9 22,15 19,18"
              stroke="#38bdf8"
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          </g>

          {/* --- ICON 2: TARGET / BULLSEYE WITH ARROW (Upper-Right lobe - precision targeting) --- */}
          <g transform="translate(62, 23) scale(0.7)">
            <circle cx="12" cy="12" r="10" stroke="#38bdf8" strokeWidth="1.5" fill="none" />
            <circle cx="12" cy="12" r="6" stroke="white" strokeWidth="1.5" fill="none" />
            <circle cx="12" cy="12" r="2" fill="#60a5fa" />
            {/* Dart/Arrow striking center */}
            <path
              d="M 22,2 L 13,11"
              stroke="white"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            <path
              d="M 20,2 L 23,2 L 23,5"
              stroke="#38bdf8"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* --- ICON 3: COG / GEAR WITH CONNECTED NODES (Center-Bottom - AI automation) --- */}
          <g transform="translate(38, 54) scale(0.7)">
            <circle cx="12" cy="12" r="8" stroke="#38bdf8" strokeWidth="1.4" fill="none" />
            {/* Cog teeth */}
            <path
              d="M 12,2 L 12,5 M 12,19 L 12,22 M 2,12 L 5,12 M 19,12 L 22,12 M 5,5 L 7,7 M 17,17 L 19,19 M 5,19 L 7,17 M 17,7 L 19,5"
              stroke="#60a5fa"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
            {/* Internal network nodes */}
            <circle cx="12" cy="12" r="2.2" fill="white" />
            <line x1="12" y1="12" x2="8" y2="9" stroke="white" strokeWidth="1.2" />
            <line x1="12" y1="12" x2="16" y2="15" stroke="white" strokeWidth="1.2" />
            <circle cx="8" cy="9" r="1.2" fill="#38bdf8" />
            <circle cx="16" cy="15" r="1.2" fill="#38bdf8" />
          </g>

          {/* --- ICON 4: BAR CHART WITH RISING TREND ARROW (Right lobe - ROI & growth) --- */}
          <g transform="translate(68, 52) scale(0.7)">
            {/* 3 Bars */}
            <rect x="2" y="12" width="3" height="8" rx="0.8" fill="#38bdf8" />
            <rect x="7" y="8" width="3" height="12" rx="0.8" fill="white" />
            <rect x="12" y="4" width="3" height="16" rx="0.8" fill="#60a5fa" />
            {/* Rising trend arrow */}
            <path
              d="M 2,10 L 7,6 L 14,2"
              stroke="#38bdf8"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M 10,2 L 15,2 L 15,7"
              stroke="white"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>

          {/* Connecting Neural Circuit Traces & Nodes */}
          <circle cx="44" cy="38" r="1.8" fill="#93c5fd" />
          <circle cx="56" cy="48" r="1.8" fill="#38bdf8" />
          <circle cx="34" cy="46" r="1.5" fill="#60a5fa" />
          <line x1="44" y1="38" x2="56" y2="48" stroke="url(#vowiiGlow)" strokeWidth="1" strokeDasharray="1.5 1.5" />
          <line x1="34" y1="46" x2="38" y2="56" stroke="url(#vowiiGlow)" strokeWidth="1" strokeDasharray="1.5 1.5" />
        </svg>
      </div>

      {/* Brand Typography */}
      {showText && (
        <div className="flex flex-col">
          <div className="flex items-baseline tracking-tight leading-none">
            <span className={`font-black tracking-wider text-white ${text}`}>
              VOWII
            </span>
          </div>
          <span className={`font-extrabold uppercase tracking-[0.2em] text-blue-400 leading-tight mt-0.5 ${sub}`}>
            AI MARKETING
          </span>
        </div>
      )}
    </div>
  );
}
