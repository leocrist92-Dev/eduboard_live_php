import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { boardService } from '../services/boardService';
import SessionHistoryDrawer from '../components/drawers/SessionHistoryDrawer';

export default function WorkspacesPage() {
  const navigate = useNavigate();
  const [workspaces, setWorkspaces] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [successMsg, setSuccessMsg] = useState(null);

  const [isCreating, setIsCreating] = useState(false);
  const [newTitle, setNewTitle] = useState('');

  // Formulario para unirse mediante código UUID (HU-006)
  const [isJoining, setIsJoining] = useState(false);
  const [inviteCode, setInviteCode] = useState('');
  const [joiningLoading, setJoiningLoading] = useState(false);

  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const fetchWorkspaces = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await boardService.getWorkspaces();
      setWorkspaces(response.data || []);
    } catch {
      setError('No se pudieron cargar los espacios desde el servidor.');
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
      await boardService.createWorkspace(newTitle.trim(), 'GNRL');
      setIsCreating(false);
      setNewTitle('');
      fetchWorkspaces();
    } catch {
      setError('Error al crear el espacio.');
    }
  };

  const handleJoinByCode = async (e) => {
    e.preventDefault();
    if (!inviteCode.trim() || joiningLoading) return;

    setJoiningLoading(true);
    setError(null);
    setSuccessMsg(null);

    try {
      const res = await boardService.joinWorkspace(inviteCode.trim());
      if (res.status === 'success') {
        setIsJoining(false);
        setInviteCode('');
        setSuccessMsg(res.message || 'Te has vinculado al tablero correctamente.');
        setTimeout(() => setSuccessMsg(null), 4000);
        fetchWorkspaces();
      }
    } catch (err) {
      setError(err.message || 'No se pudo vincular con ese código de tablero.');
    } finally {
      setJoiningLoading(false);
    }
  };

  const handleDelete = async (e, id) => {
    e.stopPropagation();
    try {
      await boardService.archiveBoard(id);
      setWorkspaces((prev) => prev.filter((ws) => ws.id_tablero !== id));
    } catch {
      setError('Error al eliminar el espacio.');
    }
  };

  return (
    <div className="pt-20 pb-24 px-8 max-w-7xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Espacios de Trabajo</h1>
          <p className="text-sm text-slate-500">Tus tableros y grupos activos en MySQL</p>
        </div>

        <div className="flex items-center gap-2.5">
          {!isJoining && (
            <button
              type="button"
              onClick={() => {
                setIsCreating(false);
                setIsJoining(true);
              }}
              className="h-10 px-4 bg-white border border-slate-300 hover:border-indigo-400 text-slate-700 font-semibold rounded-lg shadow-xs text-sm flex items-center gap-1.5 transition-colors"
            >
              <span className="material-symbols-outlined text-[18px] text-indigo-600">
                key
              </span>
              <span>Unirse con Código</span>
            </button>
          )}

          {!isCreating && (
            <button
              type="button"
              onClick={() => {
                setIsJoining(false);
                setIsCreating(true);
              }}
              className="h-10 px-4 bg-indigo-600 text-white font-semibold rounded-lg shadow-md hover:bg-indigo-700 text-sm flex items-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[18px]">add</span>
              <span>Crear Workspace</span>
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-rose-50 text-rose-700 text-sm font-bold rounded-lg border border-rose-200 flex items-center justify-between">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} className="text-xs underline">
            Cerrar
          </button>
        </div>
      )}

      {successMsg && (
        <div className="mb-4 p-3 bg-emerald-50 text-emerald-800 text-sm font-bold rounded-lg border border-emerald-200">
          {successMsg}
        </div>
      )}

      {/* Formulario Unirse con Código (HU-006) */}
      {isJoining && (
        <form
          onSubmit={handleJoinByCode}
          className="mb-8 p-4 bg-white rounded-xl border border-indigo-200 shadow-sm flex flex-col sm:flex-row items-end gap-4"
        >
          <div className="flex-1 w-full">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Código UUID del Tablero Compartido
            </label>
            <input
              type="text"
              autoFocus
              required
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm font-mono outline-none focus:ring-2 focus:ring-indigo-600"
              placeholder="Ej: ws-47b4-2439"
            />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={joiningLoading}
              className="h-10 px-6 bg-indigo-600 text-white font-bold rounded-lg disabled:opacity-50"
            >
              {joiningLoading ? 'Vinculando...' : 'Unirme al Tablero'}
            </button>
            <button
              type="button"
              onClick={() => setIsJoining(false)}
              className="h-10 px-4 bg-slate-200 text-slate-700 font-bold rounded-lg"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {/* Formulario Crear Workspace */}
      {isCreating && (
        <form
          onSubmit={handleCreate}
          className="mb-8 p-4 bg-white rounded-xl border border-indigo-200 shadow-sm flex items-end gap-4"
        >
          <div className="flex-1">
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nombre del Espacio
            </label>
            <input
              type="text"
              autoFocus
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-indigo-600"
              placeholder="Ej: Física Cuántica"
            />
          </div>
          <button type="submit" className="h-10 px-6 bg-emerald-600 text-white font-bold rounded-lg">
            Guardar
          </button>
          <button
            type="button"
            onClick={() => setIsCreating(false)}
            className="h-10 px-4 bg-slate-200 text-slate-700 font-bold rounded-lg"
          >
            Cancelar
          </button>
        </form>
      )}

      {loading ? (
        <div className="flex justify-center p-12 text-slate-500 font-mono text-sm">
          Consultando Base de Datos...
        </div>
      ) : workspaces.length === 0 ? (
        <div className="text-center p-12 bg-white rounded-2xl border border-dashed border-slate-300 text-slate-500 font-semibold">
          No tienes ningún espacio de trabajo activo. Crea uno nuevo o únete con un código.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {workspaces.map((ws) => (
            <div
              key={ws.id_tablero}
              onClick={() => navigate(`/board/${ws.id_tablero}/canvas`)}
              className="bg-white rounded-2xl p-6 border border-slate-200 shadow-sm hover:shadow-md transition-all cursor-pointer flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="px-3 py-1 rounded-full bg-indigo-600 text-white font-mono text-xs font-bold">
                    ID: {ws.id_tablero.substring(0, 12)}
                  </span>
                  <button
                    type="button"
                    onClick={(e) => handleDelete(e, ws.id_tablero)}
                    className="px-2 py-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-all flex items-center gap-1 text-xs font-semibold"
                    title="Archivar"
                  >
                    <span className="material-symbols-outlined text-[18px]">delete</span>
                  </button>
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2">{ws.titulo}</h3>
                <p className="text-xs text-slate-500">Haz clic para abrir el tablero y ver tarjetas</p>
              </div>

              {/* Barra de acciones de la tarjeta con botón Participantes */}
              <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    navigate(`/workspace/${ws.id_tablero}/members`);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center gap-1.5 transition-colors"
                >
                  <span className="material-symbols-outlined text-[16px]">group_add</span>
                  <span>Participantes</span>
                </button>

                <span className="text-xs font-bold text-slate-600 group-hover:text-indigo-600 flex items-center gap-1">
                  <span>Abrir Lienzo</span>
                  <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Barra Inferior Desplegable para Ver el Historial desde Workspaces */}
      {!isHistoryOpen && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30">
          <button
            type="button"
            onClick={() => setIsHistoryOpen(true)}
            className="bg-slate-900 hover:bg-indigo-600 text-white px-5 py-2.5 rounded-full shadow-xl flex items-center gap-2 text-xs font-bold transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">keyboard_arrow_up</span>
            <span>Ver Historial de Actividad Reciente</span>
          </button>
        </div>
      )}

      {isHistoryOpen && (
        <SessionHistoryDrawer
          boardId=""
          cardsCount={workspaces.length}
          onClose={() => setIsHistoryOpen(false)}
        />
      )}
    </div>
  );
}