import React, { useState, useEffect } from 'react';
import { auditService } from '../services/auditService';
import ForensicsDrawer from '../components/drawers/ForensicsDrawer';

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState(null);

  useEffect(() => {
    const fetchLogs = async () => {
      try {
        const response = await auditService.getLogs();
        if (response.data) {
          setLogs(response.data);
        } else {
          // Datos de prueba fallback
          setLogs([
            { id: '#L-882910', timestamp: '2026-11-03 16:04:12', actor: 'Dr. Roberto Silva', action: 'USER_EXPELLED', target: 'usr_3310', ip: '190.25.112.44' }
          ]);
        }
      } catch (error) {
        console.error('Error fetching logs:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, []);

  return (
    <div className="pt-20 px-8 max-w-7xl mx-auto">
      <div className="flex items-center justify-between mb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-100 text-emerald-900 text-xs font-mono font-semibold mb-2">
            <span className="material-symbols-outlined text-[14px]">enhanced_encryption</span>
            COMPLIANCE MODE • WORM PROTOCOL
          </span>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Bitácora de Auditoría Forense y Logs de Seguridad</h1>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden min-h-[400px]">
        {loading ? (
          <div className="flex justify-center items-center h-48 text-slate-500 font-mono text-sm">Inspeccionando registros inmutables...</div>
        ) : (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-500 font-mono text-xs uppercase border-b border-slate-200">
                <th className="p-4">Log ID</th>
                <th className="p-4">Timestamp (UTC)</th>
                <th className="p-4">Actor</th>
                <th className="p-4">Acción</th>
                <th className="p-4 text-center">Forense</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-xs">
              {logs.map((log) => (
                <tr key={log.id || log.id_log} className="hover:bg-slate-50 transition-colors">
                  <td className="p-4 font-bold text-indigo-600">{log.id || log.id_log}</td>
                  <td className="p-4 text-slate-600">{log.timestamp || log.fecha_evento}</td>
                  <td className="p-4 font-sans font-semibold text-slate-900">{log.actor || log.id_usuario}</td>
                  <td className="p-4">
                    <span className="px-2 py-0.5 rounded bg-rose-100 text-rose-800 font-bold">
                      {log.action || log.accion}
                    </span>
                  </td>
                  <td className="p-4 text-center">
                    <button
                      onClick={() => setSelectedLog(log)}
                      className="px-3 py-1 bg-indigo-600 text-white rounded text-xs font-semibold hover:bg-indigo-700 transition-colors"
                    >
                      Inspeccionar JSON
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selectedLog && (
        <ForensicsDrawer log={selectedLog} onClose={() => setSelectedLog(null)} />
      )}
    </div>
  );
}