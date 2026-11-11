import React from 'react';

export default function StickyNoteCard({ card, onSelectCard, onToggleLock }) {
  return (
    <div
      style={{ left: `${card.x}px`, top: `${card.y}px` }}
      className={`absolute w-72 p-4 rounded-xl shadow-md transition-shadow hover:shadow-lg border select-none ${
        card.color || 'bg-amber-50 border-amber-200 text-amber-950'
      }`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-white/70 text-slate-700 font-mono">
          {card.tag || 'Cátedra'}
        </span>
        <div className="flex items-center gap-1">
          <button
            onClick={() => onToggleLock(card.id)}
            className={`w-6 h-6 rounded flex items-center justify-center transition-colors ${
              card.isLocked ? 'text-rose-600 bg-rose-100' : 'text-slate-400 hover:text-slate-700'
            }`}
            title={card.isLocked ? 'Tarjeta Inmutable Docente' : 'Fijar Tarjeta'}
          >
            <span className="material-symbols-outlined text-[16px]">push_pin</span>
          </button>
          <button
            onClick={() => onSelectCard(card)}
            className="w-6 h-6 rounded text-slate-400 hover:text-indigo-600 flex items-center justify-center"
            title="Debate y Comentarios"
          >
            <span className="material-symbols-outlined text-[16px]">forum</span>
          </button>
        </div>
      </div>
      <h4 className="font-semibold text-slate-900 text-sm mb-1">{card.title}</h4>
      <p className="text-xs text-slate-700 leading-relaxed mb-3">{card.content}</p>
      {card.latex && (
        <div className="bg-white/80 p-2 rounded-lg font-mono text-xs text-slate-900 border border-slate-200/60 mb-2">
          {card.latex}
        </div>
      )}
      <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono pt-2 border-t border-black/5">
        <span>Por: {card.author}</span>
        <span>{card.commentsCount || 0} Comentarios</span>
      </div>
    </div>
  );
}