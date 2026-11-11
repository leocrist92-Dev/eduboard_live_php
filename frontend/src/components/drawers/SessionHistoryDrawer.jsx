import React from 'react';

export default function SessionHistoryDrawer({ onClose }) {
  return (
    <aside className="absolute top-16 right-0 w-96 h-[calc(100vh-4rem)] bg-white border-l border-slate-200 shadow-2xl z-40 p-6 flex flex-col">
      <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
        <div>
          <h3 className="font-bold text-slate-900 text-base">Historial de Actividad</h3>
          <p className="text-xs text-slate-500">Sincronización cronológica y analítica docente</p>
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-slate-700">
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold text-xs shrink-0">
            CR
          </div>
          <div className="bg-slate-50 p-3 rounded-xl flex-1 border border-slate-100">
            <p className="text-xs text-slate-900 font-semibold">Carlos Ruiz movió tarjeta</p>
            <span className="text-[10px] text-slate-400 font-mono block mt-1">Hace 2 min • [X: 420, Y: 180]</span>
          </div>
        </div>
      </div>

      <div className="pt-4 border-t border-slate-100 mt-4 bg-slate-50 p-4 rounded-xl">
        <span className="text-xs font-bold text-slate-900 block mb-2">Evaluación Pedagógica</span>
        <div className="grid grid-cols-3 gap-2 text-center font-mono">
          <div className="bg-white p-2 rounded border">
            <span className="block font-bold text-sm text-slate-900">8</span>
            <span className="text-[10px] text-slate-500">Tarjetas</span>
          </div>
          <div className="bg-white p-2 rounded border">
            <span className="block font-bold text-sm text-slate-900">3</span>
            <span className="text-[10px] text-slate-500">Debates</span>
          </div>
          <div className="bg-white p-2 rounded border">
            <span className="block font-bold text-sm text-slate-900">14</span>
            <span className="text-[10px] text-slate-500">Acciones</span>
          </div>
        </div>
      </div>
    </aside>
  );
}