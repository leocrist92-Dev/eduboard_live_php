import React, { useState, useEffect } from 'react';
import { cardService } from '../../services/cardService';

export default function SessionHistoryDrawer({ boardId = '', cardsCount = 0, onClose }) {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const loadHistory = async () => {
      setLoading(true);
      try {
        if (typeof cardService.getHistory === 'function') {
          const res = await cardService.getHistory(boardId);
          if (isMounted && res.status === 'success' && Array.isArray(res.data)) {
            setEvents(res.data);
          }
        }
      } catch (err) {
        console.error('Error cargando historial:', err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };
    loadHistory();
    return () => {
      isMounted = false;
    };
  }, [boardId]);

  return (
    <div className="fixed inset-x-0 bottom-0 z-50 bg-white border-t-2 border-indigo-600 shadow-[0_-15px_40px_rgba(15,23,42,0.18)] rounded-t-3xl max-h-[65vh] flex flex-col transition-all">
      <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <span className="material-symbols-outlined text-[20px]">history_edu</span>
          </div>
          <div>
            <h3 className="font-bold text-slate-900 text-sm">
              Historial de Actividad y Analítica Docente
            </h3>
            <p className="text-xs text-slate-500">
              Registro cronológico auditado en MySQL ({events.length} eventos recientes)
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="px-3.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1.5"
        >
          <span className="material-symbols-outlined text-[18px]">keyboard_arrow_down</span>
          <span>Bajar Panel</span>
        </button>
      </div>

      <div className="p-6 overflow-y-auto grid grid-cols-1 lg:grid-cols-3 gap-6 max-w-7xl mx-auto w-full">
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200/80 flex flex-col justify-between">
          <span className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-3">
            Métricas de Sesión Activa
          </span>
          <div className="grid grid-cols-2 gap-3 font-mono">
            <div className="bg-white p-3 rounded-xl border border-slate-200/70">
              <span className="block font-extrabold text-xl text-indigo-600">{cardsCount}</span>
              <span className="text-[11px] text-slate-500">Elementos Activos</span>
            </div>
            <div className="bg-white p-3 rounded-xl border border-slate-200/70">
              <span className="block font-extrabold text-xl text-emerald-600">{events.length}</span>
              <span className="text-[11px] text-slate-500">Eventos Auditados</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-2 space-y-2.5">
          {loading ? (
            <div className="text-center py-8 text-xs font-mono text-slate-400">
              Consultando bitácora de actividad en MySQL...
            </div>
          ) : events.length === 0 ? (
            <div className="text-center py-8 bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
              No hay eventos registrados todavía en esta sesión.
            </div>
          ) : (
            events.map((ev) => (
              <div
                key={ev.id_log}
                className="flex items-center justify-between gap-4 p-3 rounded-xl bg-slate-50 border border-slate-200/60 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="px-2 py-0.5 rounded bg-indigo-100 text-indigo-800 font-mono font-bold text-[11px]">
                    {ev.accion}
                  </span>
                  <span className="font-semibold text-slate-800">
                    {ev.actor_nombre || 'Sistema'}
                  </span>
                  <span className="text-slate-500 hidden sm:inline">
                    • {ev.entidad_afectada}
                  </span>
                </div>
                <span className="font-mono text-[11px] text-slate-400 shrink-0">
                  {ev.fecha_evento}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}