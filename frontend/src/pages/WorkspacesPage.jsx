import React from 'react';
import { useNavigate } from 'react-router-dom';

export default function WorkspacesPage() {
  const navigate = useNavigate();

  const workspaces = [
    { id: 'ws-mat-301', title: 'Cálculo Multivariado', code: 'MAT-301', members: 18, boards: 4, color: 'bg-indigo-600' },
    { id: 'ws-alg-102', title: 'Algoritmos y Estructuras', code: 'CC-102', members: 24, boards: 6, color: 'bg-emerald-600' },
    { id: 'ws-fis-201', title: 'Física Electromagnética', code: 'FIS-201', members: 12, boards: 3, color: 'bg-purple-600' }
  ];

  return (
    <div className="pt-20 px-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Espacios de Trabajo (Workspaces)</h1>
          <p className="text-sm text-slate-500">Gestión de asignaturas y grupos colaborativos de estudio</p>
        </div>
        <button className="h-10 px-4 bg-indigo-600 text-white font-semibold rounded-lg shadow-md hover:bg-indigo-700 transition-colors flex items-center gap-2 text-sm">
          <span className="material-symbols-outlined text-[18px]">add</span>
          Crear Workspace
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {workspaces.map((ws) => (
          <div
            key={ws.id}
            onClick={() => navigate(`/workspace/${ws.id}/boards`)}
            className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
          >
            <div>
              <div className="flex items-center justify-between mb-4">
                <span className={`px-3 py-1 rounded-full text-white font-mono text-xs font-bold ${ws.color}`}>
                  {ws.code}
                </span>
                <span className="text-xs text-slate-400 font-mono">ID: {ws.id}</span>
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">{ws.title}</h3>
              <p className="text-xs text-slate-500">Espacio sincrónico activo con soporte de roles y moderación.</p>
            </div>
            <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 font-semibold">
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px]">group</span>
                {ws.members} Integrantes
              </span>
              <span className="flex items-center gap-1">
                <span className="material-symbols-outlined text-[16px]">dashboard</span>
                {ws.boards} Lienzos
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}