import React from 'react';

export default function WorkspaceMembersPage() {
  const members = [
    { id: 'usr_8819', name: 'Dr. Roberto Silva', role: 'Docente Titular', email: 'roberto.silva@uni.edu.co' },
    { id: 'usr_3310', name: 'Carlos Ruiz', role: 'Estudiante', email: 'carlos.ruiz@est.uni.edu.co' }
  ];

  return (
    <div className="pt-20 px-8 max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Gestión de Miembros del Workspace</h1>
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 text-slate-500 text-xs font-mono uppercase">
              <th className="p-4">Usuario</th>
              <th className="p-4">Correo</th>
              <th className="p-4">Rol</th>
              <th className="p-4 text-center">Acción Moderación</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {members.map(m => (
              <tr key={m.id}>
                <td className="p-4 font-bold text-slate-900">{m.name}</td>
                <td className="p-4 text-slate-600">{m.email}</td>
                <td className="p-4 font-mono text-xs">{m.role}</td>
                <td className="p-4 text-center">
                  <button className="px-3 py-1 bg-rose-100 text-rose-700 hover:bg-rose-200 rounded font-bold text-xs">
                    Expulsar
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}