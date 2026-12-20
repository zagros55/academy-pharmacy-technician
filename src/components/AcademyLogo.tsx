import React from 'react';

interface AcademyLogoProps {
  size?: number;
  accentColor?: string;
}

export const AcademyLogo: React.FC<AcademyLogoProps> = ({
  size = 42,
  accentColor = '#22d3ee',
}) => {
  return (
    <div
      style={{ width: size, height: size }}
      className="relative flex shrink-0 items-center justify-center rounded-xl border border-white/25 bg-gradient-to-br from-sky-400/25 via-cyan-300/10 to-slate-900/60 shadow-[0_10px_28px_-8px_rgba(34,211,238,0.45),inset_0_1px_0_rgba(255,255,255,0.4)] backdrop-blur-xl"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 48 48"
        className="h-[78%] w-[78%] drop-shadow-[0_4px_10px_rgba(6,182,212,0.4)]"
        fill="none"
      >
        <defs>
          <linearGradient id="glassCrossGrad" x1="6" y1="6" x2="42" y2="42" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.52" />
            <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.22" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0.45" />
          </linearGradient>
          <linearGradient id="capsuleTopGrad" x1="24" y1="10" x2="24" y2="24" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#0284c7" stopOpacity="0.9" />
          </linearGradient>
          <linearGradient id="capsuleBottomGrad" x1="24" y1="24" x2="24" y2="38" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.95" />
            <stop offset="100%" stopColor="#0891b2" stopOpacity="0.88" />
          </linearGradient>
        </defs>

        {/* Frosted 3D Medical Cross Base */}
        <path
          d="M19 7C19 5.895 19.895 5 21 5H27C28.105 5 29 5.895 29 7V19H41C42.105 19 43 19.895 43 21V27C43 28.105 42.105 29 41 29H29V41C29 42.105 28.105 43 27 43H21C19.895 43 19 42.105 19 41V29H7C5.895 29 5 28.105 5 27V21C5 19.895 5.895 19 7 19H19V7Z"
          fill="url(#glassCrossGrad)"
          stroke="rgba(255,255,255,0.45)"
          strokeWidth="1.2"
        />

        {/* Interlocked 3D Glass Capsule */}
        <rect
          x="18"
          y="11"
          width="12"
          height="13.5"
          rx="6"
          fill="url(#capsuleTopGrad)"
          stroke="rgba(255,255,255,0.65)"
          strokeWidth="0.9"
        />
        <path
          d="M18 24H30V31C30 34.3137 27.3137 37 24 37C20.6863 37 18 34.3137 18 31V24Z"
          fill="url(#capsuleBottomGrad)"
          stroke="rgba(255,255,255,0.5)"
          strokeWidth="0.9"
        />

        {/* Specular Light Highlight & Academic Mortar Chevron */}
        <path
          d="M21 15.5V20"
          stroke="rgba(255,255,255,0.8)"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        <path
          d="M12 37L24 41.5L36 37"
          stroke="rgba(186,230,253,0.75)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};
