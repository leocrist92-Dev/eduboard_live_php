import React, { useState } from 'react';
import { Link } from 'react-router-dom';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-slate-100 p-4">
      <div className="w-full max-w-md bg-white p-8 rounded-2xl shadow-xl border border-slate-200">
        <h2 className="text-2xl font-bold text-slate-900 text-center mb-2">Recuperar Contraseña</h2>
        <p className="text-xs text-slate-500 text-center mb-6">Enviaremos un enlace de restauración a tu correo institucional.</p>
        
        {submitted ? (
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold text-center">
            ¡Correo enviado! Revisa tu bandeja de entrada para restablecer tu contraseña.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Correo Electrónico</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="usuario@universidad.edu.co"
                className="w-full h-10 px-3 rounded-lg border border-slate-300 text-sm outline-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>
            <button type="submit" className="w-full h-10 bg-indigo-600 text-white font-semibold rounded-lg text-sm shadow-md hover:bg-indigo-700 transition-colors">
              Enviar Enlace
            </button>
          </form>
        )}
        <div className="mt-6 text-center text-xs">
          <Link to="/login" className="text-indigo-600 font-semibold hover:underline">Volver al Login</Link>
        </div>
      </div>
    </div>
  );
}