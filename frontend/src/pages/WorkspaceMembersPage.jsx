import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { boardService } from '../services/boardService';
import { useAuth } from '../context/AuthContext';

export default function WorkspaceMembersPage() {
  const { workspaceId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [members, setMembers] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // Panel de vinculación de estudiantes y profesores
  const [isLinkingOpen, setIsLinkingOpen] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRoleId, setSelectedRoleId] = useState(3); // 3 = Estudiante/Colaborador, 2 = Docente/Co-Editor
  const [linkingUserId, setLinkingUserId] = useState(null);

  // Confirmación en dos clics para expulsar
  const [confirmExpelId, setConfirmExpelId] = useState(null);
  const [copiedCode, setCopiedCode] = useState(false);

  // Mensajes de estado limpios en pantalla
  const [feedback, setFeedback] = useState(null); // { type: 'success' | 'error', text: string }

  const showFeedback = (type, text) => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4500);
  };

  const fetchMembersAndUsers = useCallback(async () => {
    setLoading(true);
    try {
      const [membersRes, usersRes] = await Promise.all([
        boardService.getWorkspaceMembers(workspaceId),
        boardService.getAllUsers()
      ]);

      if (Array.isArray(membersRes.data)) {
        setMembers(membersRes.data);
      }
      if (Array.isArray(usersRes.data)) {
        setAllUsers(usersRes.data);
      }
    } catch (err) {
      showFeedback('error', err.message || 'Error al cargar los participantes del tablero.');
    } finally {
      setLoading(false);
    }
  }, [workspaceId]);

  useEffect(() => {
    fetchMembersAndUsers();
  }, [fetchMembersAndUsers]);

  const handleRefreshDirectory = async () => {
    setLoadingUsers(true);
    try {
      const usersRes = await boardService.getAllUsers();
      if (Array.isArray(usersRes.data)) {
        setAllUsers(usersRes.data);
      }
    } catch (err) {
      showFeedback('error', err.message || 'No se pudo actualizar el directorio de usuarios.');
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleLinkUser = async (candidate) => {
    if (linkingUserId) return;
    setLinkingUserId(candidate.id_usuario);

    try {
      const response = await boardService.addMember(
        workspaceId,
        candidate.id_usuario,
        selectedRoleId
      );

      if (response.status === 'success' && response.data) {
        setMembers((prev) => {
          const exists = prev.some((m) => m.id === response.data.id);
          if (exists) {
            return prev.map((m) => (m.id === response.data.id ? response.data : m));
          }
          return [...prev, response.data];
        });
        showFeedback(
          'success',
          `${candidate.nombre_completo} vinculado al tablero como ${
            selectedRoleId === 2 ? 'Docente / Co-Editor' : 'Estudiante / Colaborador'
          }.`
        );
      }
    } catch (err) {
      showFeedback('error', err.message || 'No se pudo vincular al participante.');
    } finally {
      setLinkingUserId(null);
    }
  };

  const handleExpelClick = async (member) => {
    if (member.id === user?.id) return;

    if (confirmExpelId !== member.id) {
      setConfirmExpelId(member.id);
      setTimeout(() => setConfirmExpelId(null), 3500);
      return;
    }

    setConfirmExpelId(null);
    try {
      await boardService.expelMember(workspaceId, member.id);
      setMembers((prev) => prev.filter((m) => m.id !== member.id));
      showFeedback('success', `${member.name} fue desvinculado del tablero.`);
    } catch (err) {
      showFeedback('error', err.message || 'Error al desvincular participante.');
    }
  };

  const handleCopyInviteCode = () => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(workspaceId);
    }
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const memberIdsSet = new Set(members.map((m) => m.id));

  const filteredDirectory = allUsers.filter((u) => {
    const query = searchTerm.toLowerCase().trim();
    if (!query) return true;
    const nameMatch = (u.nombre_completo || '').toLowerCase().includes(query);
    const emailMatch = (u.correo_electronico || '').toLowerCase().includes(query);
    return nameMatch || emailMatch;
  });

  const getRoleBadge = (member) => {
    const roleId = Number(member.id_rol);
    const roleLabel = (member.role || '').toLowerCase();

    if (roleId === 1 || roleLabel.includes('propietario')) {
      return (
        <span className="px-2.5 py-1 rounded-full bg-indigo-100 text-indigo-800 font-mono text-xs font-bold">
          PROPIETARIO / DOCENTE
        </span>
      );
    }
    if (roleId === 2 || roleLabel.includes('editor')) {
      return (
        <span className="px-2.5 py-1 rounded-full bg-purple-100 text-purple-800 font-mono text-xs font-bold">
          DOCENTE / CO-EDITOR
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-mono text-xs font-bold">
        ESTUDIANTE / COLABORADOR
      </span>
    );
  };

  return (
    <div className="pt-20 pb-16 px-6 sm:px-8 max-w-6xl mx-auto">
      {/* Cabecera y Navegación de Regreso al Lienzo */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <button
              type="button"
              onClick={() => navigate(`/board/${workspaceId}/canvas`)}
              className="text-xs font-bold text-indigo-600 hover:underline flex items-center gap-1"
            >
              <span className="material-symbols-outlined text-[16px]">arrow_back</span>
              Volver al Lienzo
            </button>
            <span className="text-slate-300">•</span>
            <span className="text-xs font-mono text-slate-500">Tablero #{workspaceId}</span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Participantes del Tablero
          </h1>
          <p className="text-sm text-slate-500">
            Vincula estudiantes y profesores registrados para colaborar en tiempo real
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Código de Invitación Copiable (HU-006) */}
          <button
            type="button"
            onClick={handleCopyInviteCode}
            className="h-10 px-3.5 bg-white border border-slate-200 hover:border-indigo-300 text-slate-700 rounded-xl text-xs font-mono font-bold shadow-xs flex items-center gap-2 transition-colors"
            title="Copiar código para compartir con estudiantes"
          >
            <span className="material-symbols-outlined text-[17px] text-indigo-600">
              {copiedCode ? 'check_circle' : 'content_copy'}
            </span>
            <span>{copiedCode ? '¡Código Copiado!' : `Código: ${workspaceId}`}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsLinkingOpen((prev) => !prev)}
            className="h-10 px-4 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md text-xs flex items-center gap-1.5 transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">
              {isLinkingOpen ? 'expand_less' : 'person_add'}
            </span>
            <span>{isLinkingOpen ? 'Ocultar Directorio' : 'Vincular Participantes'}</span>
          </button>
        </div>
      </div>

      {/* Notificación de Estado */}
      {feedback && (
        <div
          className={`mb-5 p-3.5 rounded-xl border text-xs font-semibold flex items-center justify-between ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">
              {feedback.type === 'success' ? 'check_circle' : 'error'}
            </span>
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="font-bold underline ml-4"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* PANEL DE SELECCIÓN DE ESTUDIANTES Y PROFESORES PARA VINCULAR */}
      {isLinkingOpen && (
        <section className="mb-8 bg-white rounded-2xl border border-indigo-200/80 shadow-sm p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 mb-4">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <span className="material-symbols-outlined text-indigo-600 text-[20px]">
                  group_add
                </span>
                Directorio de Estudiantes y Profesores Disponibles
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Selecciona el rol con el que ingresará y haz clic en Vincular
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Selector de Rol RBAC */}
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-slate-600">Rol al vincular:</label>
                <select
                  value={selectedRoleId}
                  onChange={(e) => setSelectedRoleId(Number(e.target.value))}
                  className="h-9 px-3 rounded-lg border border-slate-300 bg-slate-50 text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-600"
                >
                  <option value={3}>Estudiante / Colaborador</option>
                  <option value={2}>Docente / Co-Editor</option>
                </select>
              </div>

              <button
                type="button"
                onClick={handleRefreshDirectory}
                disabled={loadingUsers}
                className="h-9 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold flex items-center gap-1"
                title="Actualizar lista de usuarios"
              >
                <span className="material-symbols-outlined text-[16px]">refresh</span>
                <span>{loadingUsers ? '...' : 'Actualizar'}</span>
              </button>
            </div>
          </div>

          {/* Buscador por nombre o correo */}
          <div className="mb-4 relative">
            <span className="material-symbols-outlined text-[18px] text-slate-400 absolute left-3 top-1/2 -translate-y-1/2">
              search
            </span>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar estudiante o profesor por nombre o correo institucional..."
              className="w-full h-10 pl-9 pr-4 rounded-xl border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-indigo-600"
            />
          </div>

          {/* Lista de Candidatos */}
          {loading ? (
            <div className="py-8 text-center font-mono text-xs text-slate-400">
              Consultando directorio de usuarios en MySQL...
            </div>
          ) : filteredDirectory.length === 0 ? (
            <div className="py-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
              No se encontraron usuarios que coincidan con la búsqueda.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
              {filteredDirectory.map((candidate) => {
                const alreadyLinked = memberIdsSet.has(candidate.id_usuario);
                const isProcessing = linkingUserId === candidate.id_usuario;

                return (
                  <div
                    key={candidate.id_usuario}
                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-colors ${
                      alreadyLinked
                        ? 'bg-slate-50 border-slate-200/80'
                        : 'bg-white border-slate-200 hover:border-indigo-300'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 rounded-full bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center shrink-0">
                        {(candidate.nombre_completo || 'U').charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">
                          {candidate.nombre_completo}
                        </p>
                        <p className="text-[11px] text-slate-500 truncate">
                          {candidate.correo_electronico}
                        </p>
                      </div>
                    </div>

                    {alreadyLinked ? (
                      <span className="px-3 py-1.5 rounded-lg bg-emerald-100 text-emerald-800 text-[11px] font-bold shrink-0 flex items-center gap-1">
                        <span className="material-symbols-outlined text-[14px]">check</span>
                        Vinculado
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={isProcessing}
                        onClick={() => handleLinkUser(candidate)}
                        className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold shrink-0 shadow-xs transition-colors disabled:opacity-50"
                      >
                        {isProcessing ? 'Vinculando...' : '+ Vincular'}
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TABLA DE PARTICIPANTES ACTUALMENTE VINCULADOS AL TABLERO */}
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-6 py-4 bg-slate-50/70 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">
            Integrantes Activos en este Tablero ({members.length})
          </h2>
        </div>

        {loading ? (
          <div className="p-12 text-center text-slate-500 font-mono text-sm">
            Cargando integrantes vinculados...
          </div>
        ) : members.length === 0 ? (
          <div className="p-12 text-center text-slate-500 text-sm">
            Aún no hay participantes vinculados en este tablero.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs font-mono uppercase border-b border-slate-200">
                  <th className="p-4">Participante</th>
                  <th className="p-4">Correo Institucional</th>
                  <th className="p-4">Rol Asignado</th>
                  <th className="p-4 text-center">Moderación</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {members.map((m) => {
                  const isSelf = m.id === user?.id;
                  const isOwner = Number(m.id_rol) === 1;
                  const isConfirming = confirmExpelId === m.id;

                  return (
                    <tr key={m.id} className="hover:bg-slate-50 transition-colors">
                      <td className="p-4 font-bold text-slate-900">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-indigo-600 text-white flex items-center justify-center text-xs font-bold">
                            {(m.name || 'U').charAt(0).toUpperCase()}
                          </div>
                          <span>{m.name}</span>
                          {isSelf && (
                            <span className="text-[10px] bg-slate-200 px-2 py-0.5 rounded font-mono text-slate-700">
                              Tú
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="p-4 text-slate-600 text-xs">{m.email}</td>
                      <td className="p-4">{getRoleBadge(m)}</td>
                      <td className="p-4 text-center">
                        {isSelf || isOwner ? (
                          <span className="text-xs font-mono text-slate-400">Protegido</span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleExpelClick(m)}
                            className={`px-3.5 py-1.5 rounded-lg font-bold text-xs transition-colors ${
                              isConfirming
                                ? 'bg-rose-600 text-white animate-pulse'
                                : 'bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-600 hover:text-white'
                            }`}
                          >
                            {isConfirming ? '¿Confirmar baja?' : 'Desvincular'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}