import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { boardService } from '../services/boardService';

export default function BoardsListPage() {
  const { workspaceId } = useParams();
  const navigate = useNavigate();
  
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isCreating, setIsCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const fetchBoards = async () => {
    setLoading(true);
    try {
      const response = await boardService.getBoards(workspaceId);
      if (response.data) {
        setBoards(response.data);
      } else {
        setBoards([{ id_tablero: 'b-74e', titulo: 'Derivadas Parciales', descripcion: 'Lienzo de prueba simulado' }]);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBoards();
  }, [workspaceId]);

  const handleCreateBoard = async (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    
    try {
      await boardService.createBoard(workspaceId, newTitle, newDesc);
      setIsCreating(false);
      setNewTitle('');
      setNewDesc('');
      fetchBoards();
    } catch (error) {
      console.error(error);
    }
  };

  return (
    <div className="pt-20 px-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <span className="text-xs font-mono font-semibold text-indigo-600 uppercase tracking-wider">
            Workspace: {workspaceId}
          </span>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Tableros de Cátedra y Lienzos</h1>
        </div>
        {!isCreating && (
          <button 
            onClick={() => setIsCreating(true)}
            className="h-10 px-4 bg-indigo-600 text-white font-semibold rounded-lg shadow-md hover:bg-indigo-700 transition-colors flex items-center gap-2 text-sm"
          >
            <span className="material-symbols-outlined text-[18px]">add_box</span>
            Nuevo Tablero
          </button>
        )}
      </div>

      {isCreating && (
        <form onSubmit={handleCreateBoard} className="mb-8 p-4 bg-white rounded-xl border border-indigo-200 shadow-sm flex flex-col sm:flex-row items-end gap-4">
          <div className="flex-1 w-full">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Título del Tablero</label>
            <input type="text" autoFocus required value={newTitle} onChange={e => setNewTitle(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-600 outline-none" />
          </div>
          <div className="flex-1 w-full">
            <label className="block text-xs font-semibold text-slate-700 mb-1">Descripción</label>
            <input type="text" value={newDesc} onChange={e => setNewDesc(e.target.value)} className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-600 outline-none" />
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <button type="submit" className="h-10 px-6 bg-emerald-600 text-white font-bold rounded-lg shadow hover:bg-emerald-700">Crear</button>
            <button type="button" onClick={() => setIsCreating(false)} className="h-10 px-4 bg-slate-200 text-slate-700 font-bold rounded-lg hover:bg-slate-300">Cancelar</button>
          </div>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center p-12 text-slate-500 font-mono text-sm">Cargando tableros...</div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {boards.map((b) => (
            <div key={b.id_tablero || b.id} className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold font-mono">ACTIVO</span>
                  <span className="text-[10px] text-slate-400 font-mono">#{b.id_tablero || b.id}</span>
                </div>
                <h3 className="text-base font-bold text-slate-900 mb-1">{b.titulo || b.title}</h3>
                <p className="text-xs text-slate-500 mb-4">{b.descripcion || b.desc}</p>
              </div>
              <button
                onClick={() => navigate(`/board/${b.id_tablero || b.id}/canvas`)}
                className="w-full h-9 bg-indigo-600 text-white text-xs font-semibold rounded-lg hover:bg-indigo-700 transition-colors flex items-center justify-center gap-1 shadow-sm"
              >
                <span className="material-symbols-outlined text-[16px]">brush</span>
                Abrir Lienzo Sincrónico
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}