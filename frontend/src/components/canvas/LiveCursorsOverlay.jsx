import React from 'react';

export default function LiveCursorsOverlay({ collaborators }) {
  return (
    <>
      {collaborators.map((c) => (
        <div
          key={c.id}
          style={{ left: `${c.x}px`, top: `${c.y}px` }}
          className="absolute pointer-events-none flex flex-col items-start z-30 transition-all duration-300"
        >
          <svg className="w-5 h-5 text-emerald-600 drop-shadow -rotate-45" fill="currentColor" viewBox="0 0 24 24">
            <path d="M3 3l7 18 3-7 7-3L3 3z" />
          </svg>
          <div className="bg-emerald-600 text-white px-2 py-0.5 rounded text-[10px] font-bold shadow flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
            {c.name} ({c.action})
          </div>
        </div>
      ))}
    </>
  );
}