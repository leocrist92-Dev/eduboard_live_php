import React from 'react';
import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-slate-50 p-4 text-center">
      <h1 className="text-6xl font-bold text-indigo-600 mb-2 font-mono">404</h1>
      <h2 className="text-xl font-bold text-slate-900 mb-4">Página no encontrada</h2>
      <Link to="/workspaces" className="px-4 py-2 bg-indigo-600 text-white font-semibold rounded-lg text-sm shadow-md">
        Volver a Espacios de Trabajo
      </Link>
    </div>
  );
}