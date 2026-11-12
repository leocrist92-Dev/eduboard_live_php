import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { boardService } from '../services/boardService';
import { apiRequest } from '../services/apiClient';
import { useAuth } from '../context/AuthContext';

export default function WorkspaceMembersPage() {
  const { workspaceId } = useParams();
  const { user } = useAuth(); // Para no permitir que el usuario se expulse a sí mismo
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [actionStatus, setActionStatus] = useState(null);

  useEffect(() => {
    const fetchMembers = async () => {
      try {
        // Llamada real al nuevo endpoint de PHP
        const res = await boardService.getWorkspaceMembers(workspaceId);
        if (res.data) {
          setMembers(res.data); // Ya viene mapeado desde MySQL con (id, name, email, role)
        }
      } catch (e) {
        console.error("Error cargando miembros:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchMembers();
  }, [workspaceId]);

  const handleExpel = async (userId, userName) => {
    // Evitar auto-expulsión en la UI
    if (userId === user.id) {
      alert("No puedes expulsarte a ti mismo desde aquí.");
      return;
    }

    setActionStatus(`Expulsando a ${userName}...`);
    try {
      await boardService.expelMember(workspaceId, userId);
      // Actualizar el estado local removiendo al usuario expulsado
      setMembers(members.filter(m => m.id !== userId));
      setActionStatus(null);
    } catch (error) {
      setActionStatus(`Error al expulsar: ${error.message}`);
      setTimeout(() => setActionStatus(null), 4000);
    }
  };

  return (
    <div className="pt-20 px-8 max-w-6xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Moderación de Miembros</h1>
          <p className="text-sm text-slate-500">Workspace ID: {workspaceId}</p>
        </div>
        {actionStatus && (
          <span className="px-4 py-1.5 bg-rose-100 text-rose-700 font-bold text-xs rounded-lg border border-rose-200 shadow-sm">
            {actionStatus}
          </span>
        )}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm min-h-[300px]">
        {loading ? (
          <div className="p-12 text-center text-slate-500 font-mono text-sm">Cargando directorio de integrantes...</div>
        ) : members.length === 0 ? (
          <div className="p-12 text-center text-slate-500 font-mono text-sm">No hay miembros registrados en este espacio.</div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 text-xs font-mono uppercase border-b border-slate-200">
                <th className="p-4">Usuario</th>
                <th className="p-4">Correo Institucional</th>
                <th className="p-4">Rol / Permisos</th>
                <th className="p-4 text-center">Acción Magistral</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {members.map(m => (
                <tr key={m.id} className="hover:bg-slate-50 transition-colors">
                  <td className="p-4 font-bold text-slate-900 flex items-center gap-2">
                    <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-[10px]">
                      {m.name.charAt(0).toUpperCase()}
                    </div>
                    {m.name} {m.id === user.id && <span className="text-[10px] bg-slate-200 px-2 py-0.5 rounded text-slate-600">(Tú)</span>}
                  </td>
                  <td className="p-4 text-slate-600">{m.email}</td>
                  <td className="p-4 font-mono text-xs font-semibold text-indigo-600">{m.role.toUpperCase()}</td>
                  <td className="p-4 text-center">
                    <button 
                      onClick={() => handleExpel(m.id, m.name)}
                      disabled={m.id === user.id}
                      className="px-4 py-1.5 bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-600 hover:text-white transition-colors rounded-lg font-bold text-xs shadow-sm disabled:opacity-30 disabled:hover:bg-rose-50 disabled:hover:text-rose-700"
                    >
                      Expulsar
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}