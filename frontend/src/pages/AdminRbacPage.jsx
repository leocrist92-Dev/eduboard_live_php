import React from 'react';

export default function AdminRbacPage() {
  return (
    <div className="pt-20 px-8 max-w-6xl mx-auto">
      <h1 className="text-2xl font-bold text-slate-900 mb-6">Panel de Administración de Roles RBAC</h1>
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm font-mono text-xs">
        <p className="text-slate-600">Matriz JSON de permisos base configurada para Propietarios, Editores y Visualizadores.</p>
      </div>
    </div>
  );
}