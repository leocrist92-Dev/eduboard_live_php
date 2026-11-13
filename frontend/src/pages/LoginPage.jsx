import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { authService } from '../services/authService';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  // Limpiar el error cuando el usuario intenta escribir de nuevo
  const handleInputChange = (setter) => (e) => {
    setter(e.target.value);
    if (errorMsg) setErrorMsg('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email || !password) return;
    
    setLoading(true);
    setErrorMsg('');

    try {
      const response = await authService.login(email, password);
      
      if (response.status === 'success' && response.data?.token) {
        login(response.data.user, response.data.token);
        navigate('/workspaces');
      } else {
        setErrorMsg(response.message || 'Credenciales incorrectas.');
      }
    } catch (err) {
      // El error permanece en pantalla sin desaparecer
      setErrorMsg(err.message || 'Error de conexión con el servidor MySQL/PHP.');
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
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Iniciar Sesión</h2>
        </div>

        {errorMsg && (
          <div className="mb-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold flex items-center gap-2 transition-all">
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
              onChange={handleInputChange(setEmail)}
              placeholder="correo@universidad.edu.co"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-600 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Contraseña</label>
            <input
              type="password"
              required
              value={password}
              onChange={handleInputChange(setPassword)}
              placeholder="••••••••"
              className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm focus:ring-2 focus:ring-indigo-600 outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full h-10 bg-indigo-600 text-white font-semibold rounded-lg hover:bg-indigo-700 transition-colors shadow-md text-sm flex items-center justify-center disabled:opacity-50"
          >
            {loading ? 'Validando...' : 'Ingresar'}
          </button>
        </form>

        <div className="mt-6 pt-4 border-t border-slate-100 flex flex-col items-center gap-2 text-xs">
          <Link to="/register" className="text-indigo-600 font-semibold hover:underline">
            ¿No tienes cuenta? Regístrate aquí
          </Link>
          <Link to="/forgot-password" className="text-slate-500 hover:text-indigo-600 hover:underline">
            ¿Olvidaste tu contraseña?
          </Link>
        </div>
      </div>
    </div>
  );
}