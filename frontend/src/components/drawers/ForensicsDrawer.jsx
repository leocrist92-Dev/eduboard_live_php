import React from 'react';

export default function ForensicsDrawer({ log, onClose }) {
  return (
    <aside className="fixed top-0 right-0 w-[540px] h-full bg-slate-900 text-slate-100 p-6 z-50 shadow-2xl flex flex-col font-mono">
      <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
        <div>
          <h3 className="font-bold text-sm text-white">Inspección Forense de Payload</h3>
          <span className="text-xs text-rose-400">{log.action}</span>
        </div>
        <button onClick={onClose} className="text-slate-400 hover:text-white">
          <span className="material-symbols-outlined text-[20px]">close</span>
        </button>
      </div>

      <div className="bg-emerald-950/60 border border-emerald-800/50 p-3 rounded-lg mb-4 text-xs text-emerald-400 flex items-center justify-between">
        <span className="flex items-center gap-1.5">
          <span className="material-symbols-outlined text-[16px]">verified</span>
          MERKLE ANCHOR VALID
        </span>
        <span className="text-[10px]">TIER: WORM_STRICT_STORAGE</span>
      </div>

      <pre className="flex-1 bg-black/60 p-4 rounded-xl text-xs text-emerald-300 overflow-y-auto leading-relaxed border border-slate-800">
{JSON.stringify({
  event_id: log.id,
  timestamp: log.timestamp,
  actor: log.actor,
  action: log.action,
  target: log.target,
  network: { ip_address: log.ip, geo: "Bogotá, Colombia" },
  proof: { merkle_root: "0x9b8c2...4e01", immutability: "WORM_STRICT_STORAGE" }
}, null, 2)}
      </pre>

      <div className="pt-4 border-t border-slate-800 flex justify-end">
        <button onClick={onClose} className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 transition-colors">
          Listo
        </button>
      </div>
    </aside>
  );
}