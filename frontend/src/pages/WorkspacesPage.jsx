import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { boardService } from '../services/boardService';

export default function WorkspacesPage() {
  const navigate = useNavigate();
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);

  // Estados para creación
  const [isCreating, setIsCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newCode, setNewCode] = useState('');

  const fetchWorkspaces = async () => {
    setLoading(true);
    try {
      const response = await boardService.getWorkspaces();
      if (response.data) {
        setWorkspaces(response.data);
      } else {
        // Fallback si no hay BD, cargar datos por defecto simulados
        setWorkspaces([
          { id: 'ws-mat-301', title: 'Cálculo Multivariado', code: 'MAT-301', members: 18, boards: 4, color: 'bg-indigo-600' }
        ]);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkspaces();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    
    try {
      await boardService.createWorkspace(newTitle, newCode);
      setIsCreating(false);
      setNewTitle('');
      setNewCode('');
      fetchWorkspaces(); // Recargar lista
    } catch (error) {
      console.error('Error al crear', error);
    }
  };

  return (
    <div className="pt-20 px-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Espacios de Trabajo (Workspaces)</h1>
          <p className="text-sm text-slate-500">Gestión de asignaturas y grupos colaborativos de estudio</p>
        </div>
        {!isCreating && (
          <button 
            onClick={() => setIsCreating(true)}
            className="h-10 px-4 bg-indigo-600 text-white font-semibold rounded-lg shadow-md hover:bg-indigo-700 transition-colors flex items-center gap-2 text-sm"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            Crear Workspace
          </button>
        )}
      </div>

      {isCreating && (
        <form onSubmit={handleCreate} className="mb-8 p-4 bg-white rounded-xl border border-indigo-200 shadow-sm flex items-end gap-4">
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Nombre del Espacio</label>
            <input type="text" autoFocus required value={newTitle} onChange={e => setNewTitle(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-600 outline-none" placeholder="Ej: Física Cuántica" />
          </div>
          <div className="w-32">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Código</label>
            <input type="text" value={newCode} onChange={e => setNewCode(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-600 outline-none" placeholder="FIS-401" />
          </div>
          <button type="submit" className="h-10 px-6 bg-emerald-600 text-white font-bold rounded-lg shadow hover:bg-emerald-700">Guardar</button>
          <button type="button" onClick={() => setIsCreating(false)} className="h-10 px-4 bg-slate-200 text-slate-700 font-bold rounded-lg hover:bg-slate-300">Cancelar</button>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center p-12 text-slate-500 font-mono text-sm">Cargando espacios de trabajo...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {workspaces.map((ws) => (
            <div
              key={ws.id || ws.id_tablero}
              onClick={() => navigate(`/workspace/${ws.id || ws.id_tablero}/boards`)}
              className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className={`px-3 py-1 rounded-full text-white font-mono text-xs font-bold ${ws.color || 'bg-indigo-600'}`}>
                    {ws.code || 'CODE'}
                  </span>
                  <span className="text-[10px] text-slate-400 font-mono">ID: {ws.id || ws.id_tablero}</span>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">{ws.title || ws.titulo}</h3>
                <p className="text-xs text-slate-500">Espacio sincrónico activo con soporte de roles y moderación.</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}