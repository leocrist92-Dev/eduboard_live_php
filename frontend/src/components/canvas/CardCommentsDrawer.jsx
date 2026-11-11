import React, { useState } from 'react';

export default function CardCommentsDrawer({ card, onClose }) {
  const [commentText, setCommentText] = useState('');

  return (
    <aside className="absolute top-16 right-0 w-96 h-[calc(100vh-4rem)] bg-white border-l border-slate-200 shadow-2xl z-40 p-6 flex flex-col">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
        <h3 className="font-bold text-slate-900 text-base">Hilo de Debate</h3>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>

      <div className="bg-amber-50 border border-amber-200 p-3 rounded-xl mb-4">
        <span className="text-[10px] font-mono font-bold text-amber-800">TARJETA SELECCIONADA</span>
        <h4 className="font-bold text-xs text-amber-950 mt-0.5">{card.title}</h4>
      </div>

      <div className="flex-1 overflow-y-auto space-y-3 mb-4">
        <div className="bg-slate-100 p-3 rounded-xl">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold text-slate-900">Carlos Ruiz</span>
            <span className="text-[10px] text-slate-400">10:42 AM</span>
          </div>
          <p className="text-xs text-slate-700">¿En el paso 3 se aplica la regla de la cadena multivariada?</p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <input
          type="text"
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          placeholder="Escribir comentario..."
          className="flex-1 h-9 px-3 bg-slate-100 rounded-lg border border-slate-200 text-xs outline-none focus:ring-2 focus:ring-indigo-600"
        />
        <button className="h-9 px-3 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 transition-colors">
          Enviar
        </button>
      </div>
    </aside>
  );
}