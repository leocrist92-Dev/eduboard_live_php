import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';

export default function BoardsListPage() {
  const { workspaceId } = useParams();
  const navigate = useNavigate();

  const boards = [
    { id: 'b-74e', title: 'Derivadas Parciales & Gradientes', desc: 'Repaso práctico sesión #4', cards: 8 },
    { id: 'b-902', title: 'Integrales Triples y Cambios de Variable', desc: 'Cátedra inmutable magistral', cards: 14 }
  ];

  return (
    <div className="pt-20 px-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <span className="text-xs font-mono font-semibold text-indigo-600 uppercase tracking-wider">
            Workspace: {workspaceId || 'ws-mat-301'}
          </span>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Tableros de Cátedra y Lienzos</h1>
        </div>
        <button className="h-10 px-4 bg-indigo-600 text-white font-semibold rounded-lg shadow-md hover:bg-indigo-700 transition-colors flex items-center gap-2 text-sm">
          <span className="material-symbols-outlined text-[18px]">add_box</span>
          Nuevo Tablero
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {boards.map((b) => (
          <div key={b.id} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-3">
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold font-mono">
                  ACTIVO
                </span>
                <span className="text-xs text-slate-400 font-mono">#{b.id}</span>
              </div>
              <h3 className="text-base font-bold text-slate-900 mb-1">{b.title}</h3>
              <p className="text-xs text-slate-500 mb-4">{b.desc}</p>
            </div>
            <button
              onClick={() => navigate(`/board/${b.id}/canvas`)}
              className="w-full h-9 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 transition-colors flex items-center justify-center gap-1 shadow-sm"
            >
              <span className="material-symbols-outlined text-[16px]">brush</span>
              Abrir Lienzo Sincrónico
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}