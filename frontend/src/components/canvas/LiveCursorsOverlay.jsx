import React from 'react';

const CURSOR_PALETTE = [
  { fill: 'text-emerald-600', badge: 'bg-emerald-600' },
  { fill: 'text-indigo-600', badge: 'bg-indigo-600' },
  { fill: 'text-purple-600', badge: 'bg-purple-600' },
  { fill: 'text-amber-600', badge: 'bg-amber-600' },
  { fill: 'text-rose-600', badge: 'bg-rose-600' },
  { fill: 'text-cyan-600', badge: 'bg-cyan-600' }
];

function getColorByUserId(userId = '') {
  let hash = 0;
  for (let i = 0; i < userId.length; i++) {
    hash = userId.charCodeAt(i) + ((hash << 5) - hash);
  }
  return CURSOR_PALETTE[Math.abs(hash) % CURSOR_PALETTE.length];
}

export default function LiveCursorsOverlay({ collaborators = [] }) {
  return (
    <>
      {collaborators.map((c) => {
        const theme = getColorByUserId(c.id || c.name);
        return (
          <div
            key={c.id}
            style={{ left: `${c.x}px`, top: `${c.y}px` }}
            className="absolute pointer-events-none flex flex-col items-start z-30 transition-all duration-75 ease-out"
          >
            <svg
              className={`w-5 h-5 ${theme.fill} drop-shadow -rotate-45`}
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M3 3l7 18 3-7 7-3L3 3z" />
            </svg>
            <div
              className={`${theme.badge} text-white px-2 py-0.5 rounded text-[10px] font-bold shadow flex items-center gap-1 whitespace-nowrap`}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
              <span>
                {c.name}
                {c.action ? ` (${c.action})` : ''}
              </span>
            </div>
          </div>
        );
      })}
    </>
  );
}