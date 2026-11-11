import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';

export default function LoginPage() {
  const [email, setEmail] = useState('carlos.docente@universidad.edu.co');
  const [password, setPassword] = useState('Password123!');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);

    try {
      const response = await authService.login(email, password);
      if (response.status === 'success' || response.status === 'simulated') {
        const userData = response.data?.user || {
          id: 'usr_8819',
          name: 'Dr. Roberto Silva',
          email: email,
          role: 'DOCENTE'
        };
        login(userData, response.data?.token || 'jwt_simulado');
        navigate('/workspaces');
      } else {
        setErrorMsg(response.message || 'Credenciales inválidas.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Error al conectar con la API de autenticación PHP.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-slate-200">
        <div className="flex flex-col items-center mb-6 text-center">
          <div className="w-12 h-12 rounded-xl bg-indigo-600 text-white flex items-center justify-center mb-3 shadow-lg shadow-indigo-600/30">
            <span className="material-symbols-outlined text-[28px]">draw</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Iniciar Sesión en EduBoard</h2>
          <p className="text-xs text-slate-500 mt-1">Plataforma de estudio colaborativo en tiempo real</p>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">error</span>
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Correo Institucional</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="docente@universidad.edu.co"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-600 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Contraseña</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-600 outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-10 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition-colors shadow-md text-sm flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {loading ? 'Cargando...' : 'Ingresar a la Plataforma'}
          </button>
        </form>

        <div className="mt-6 flex justify-between text-xs font-semibold">
          <Link to="/forgot-password" className="text-slate-500 hover:text-slate-900">¿Olvidaste tu contraseña?</Link>
          <Link to="/register" className="text-indigo-600 hover:underline">Crear cuenta académica</Link>
        </div>
      </div>
    </div>
  );
}