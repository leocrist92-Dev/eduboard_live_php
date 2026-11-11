import React from 'react';
import { useAuth } from '../context/AuthContext';

export default function ProfilePage() {
  const { user } = useAuth();

  return (
    <div className="pt-20 px-8 max-w-4xl mx-auto">
      <div className="bg-white rounded-2xl p-8 border border-slate-200 shadow-sm">
        <div className="flex items-center gap-6 pb-6 border-b border-slate-100 mb-6">
          <div className="w-20 h-20 rounded-full bg-indigo-600 text-white text-3xl font-bold flex items-center justify-center shadow-lg">
            {user?.name ? user.name.charAt(0) : 'U'}
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">{user?.name || 'Dr. Roberto Silva'}</h1>
            <p className="text-sm text-slate-500">{user?.email || 'docente@universidad.edu.co'}</p>
            <span className="inline-block mt-2 px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-xs font-mono font-bold">
              {user?.role || 'DOCENTE TITULAR'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}