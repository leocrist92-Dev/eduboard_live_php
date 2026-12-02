import React from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';

const AVATAR_BG = ['bg-purple-600', 'bg-emerald-600', 'bg-indigo-600', 'bg-amber-600'];

export default function Navbar() {
  const { user, logout } = useAuth();
  const { isConnected, latencyMs, onlineUsers } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();

  const navLinks = [
    { path: '/workspaces', label: 'Workspaces', icon: 'space_dashboard' },
    { path: '/board/b-74e/canvas', label: 'Lienzo Vivo', icon: 'brush' },
    { path: '/reports', label: 'Reportes', icon: 'table_view' },
    { path: '/admin/roles', label: 'Roles RBAC', icon: 'admin_panel_settings' },
    { path: '/admin/audit-logs', label: 'Auditoría WORM', icon: 'verified_user' }
  ];

  const activePeers = onlineUsers.length > 0 ? onlineUsers : user ? [user] : [];

  return (
    <header className="fixed top-0 w-full z-40 bg-white/90 backdrop-blur-xl border-b border-slate-200 shadow-sm">
      <div className="h-16 w-full px-6 flex items-center justify-between gap-4">
        {/* Marca & Estado Sync */}
        <div className="flex items-center gap-4">
          <Link to="/workspaces" className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-600 flex items-center justify-center text-white shadow-md">
              <span className="material-symbols-outlined text-[20px]">draw</span>
            </div>
            <span className="font-bold text-lg text-slate-900 tracking-tight">
              EduBoard<span className="text-indigo-600 ml-1 text-xs uppercase tracking-wider font-semibold">Live</span>
            </span>
          </Link>
          <div className="h-4 w-px bg-slate-300 hidden sm:block"></div>
          <div className="flex items-center gap-1.5 bg-slate-100 px-3 py-1 rounded-full">
            <span
              className={`w-2 h-2 rounded-full ${
                isConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
              }`}
            ></span>
            <span className="text-xs font-mono text-slate-600 font-medium">
              {isConnected ? `WS SYNCED (${latencyMs}ms)` : 'WS LOCAL'}
            </span>
          </div>
        </div>

        {/* Navegación Multi-Página */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={`px-3 py-1.5 rounded-lg text-sm font-semibold transition-all flex items-center gap-1.5 ${
                location.pathname === item.path
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">{item.icon}</span>
              {item.label}
            </Link>
          ))}
        </nav>

        {/* Usuario & Logout */}
        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center bg-slate-100 pl-3 pr-2 py-1 rounded-full gap-2">
            <span className="text-xs font-semibold text-slate-600">
              {activePeers.length} Online
            </span>
            <div className="flex items-center -space-x-2">
              {activePeers.slice(0, 4).map((peer, idx) => {
                const initials = (peer.name || 'U')
                  .split(' ')
                  .map((p) => p[0])
                  .join('')
                  .substring(0, 2)
                  .toUpperCase();
                return (
                  <div
                    key={peer.id || idx}
                    title={peer.name}
                    className={`w-6 h-6 rounded-full ${
                      AVATAR_BG[idx % AVATAR_BG.length]
                    } text-white text-[10px] flex items-center justify-center font-bold border-2 border-white`}
                  >
                    {initials}
                  </div>
                );
              })}
            </div>
          </div>
          <button 
            onClick={() => navigate('/profile')}
            className="w-9 h-9 rounded-full bg-indigo-600 text-white flex items-center justify-center font-bold shadow-md hover:opacity-90 transition-opacity"
            title="Ver Perfil"
          >
            {user?.name ? user.name.charAt(0) : 'U'}
          </button>
          <button
            onClick={logout}
            className="w-8 h-8 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center transition-colors"
            title="Cerrar Sesión"
          >
            <span className="material-symbols-outlined text-[20px]">logout</span>
          </button>
        </div>
      </div>
    </header>
  );
}