import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { cardService } from '../../services/cardService';

function formatMessageDateTime(rawDate) {
  const normalized =
    typeof rawDate === 'string' && rawDate.includes(' ') && !rawDate.includes('T')
      ? rawDate.replace(' ', 'T')
      : rawDate;

  const parsed = normalized ? new Date(normalized) : new Date();
  if (Number.isNaN(parsed.getTime())) {
    return String(rawDate || '');
  }

  return parsed.toLocaleString([], {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

export default function BoardChatDrawer({ boardId, onClose }) {
  const { user } = useAuth();
  const { subscribe, emitEvent } = useSocket();
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadChat = useCallback(async () => {
    if (!boardId) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const response = await cardService.getBoardChat(boardId);
      if (response.status === 'success' && Array.isArray(response.data)) {
        setMessages(response.data);
      }
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo cargar el chat de la sala.');
    } finally {
      setLoading(false);
    }
  }, [boardId]);

  useEffect(() => {
    loadChat();
  }, [loadChat]);

  // Escuchar mensajes del chat general enviados por compañeros en tiempo real
  useEffect(() => {
    const unsub = subscribe('BOARD_CHAT_MESSAGE', (msg) => {
      if (msg.boardId !== boardId || !msg.chatMessage) return;
      setMessages((prev) => {
        if (prev.some((m) => m.id_mensaje === msg.chatMessage.id_mensaje)) return prev;
        return [...prev, msg.chatMessage];
      });
    });

    return () => unsub();
  }, [boardId, subscribe]);

  const handleSendChat = async (e) => {
    e.preventDefault();
    if (!text.trim() || sending) return;

    const cleanText = text.trim();
    setSending(true);
    setErrorMsg('');

    try {
      const response = await cardService.sendBoardChat(boardId, cleanText);
      if (response.status === 'success') {
        setText('');
        const newChatObj = {
          id_mensaje: response.data?.id_mensaje || `chat-${Date.now()}`,
          id_usuario: user?.id,
          autor: user?.name || 'Participante',
          contenido_mensaje: cleanText,
          fecha_envio: response.data?.fecha_envio || new Date().toISOString()
        };

        setMessages((prev) => {
          if (prev.some((m) => m.id_mensaje === newChatObj.id_mensaje)) return prev;
          return [...prev, newChatObj];
        });

        // Difundir mensaje en el chat de la sala en tiempo real
        emitEvent('BOARD_CHAT_MESSAGE', {
          boardId,
          chatMessage: newChatObj
        });
      } else {
        setErrorMsg(response.message || 'No se pudo enviar el mensaje.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Error al enviar mensaje al chat.');
    } finally {
      setSending(false);
    }
  };

  return (
    <aside className="fixed top-16 right-0 w-full sm:w-96 h-[calc(100vh-4rem)] bg-white border-l border-slate-200 shadow-2xl z-40 p-5 flex flex-col">
      <div className="flex items-center justify-between pb-3.5 border-b border-slate-100 mb-3">
        <div>
          <span className="text-[10px] font-mono font-bold text-emerald-600 uppercase">
            Canal Sincrónico de Sala
          </span>
          <h3 className="font-bold text-slate-900 text-sm">
            Chat General del Tablero
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold"
        >
          Cerrar
        </button>
      </div>

      {errorMsg && (
        <div className="mb-3 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {errorMsg}
        </div>
      )}

      <div className="flex-1 overflow-y-auto space-y-2.5 mb-3 pr-1">
        {loading ? (
          <div className="text-center py-8 text-xs font-mono text-slate-400">
            Cargando mensajes de sala...
          </div>
        ) : messages.length === 0 ? (
          <div className="text-center py-8 px-4 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            <p className="text-xs font-semibold text-slate-500">
              El chat de la sala está vacío
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Saluda al grupo o coordina la sesión de estudio.
            </p>
          </div>
        ) : (
          messages.map((msg) => {
            const isMine = user?.id && msg.id_usuario === user.id;
            return (
              <div
                key={msg.id_mensaje}
                className={`p-3 rounded-xl border text-xs ${
                  isMine
                    ? 'bg-indigo-50 border-indigo-200 ml-4'
                    : 'bg-slate-50 border-slate-200/70 mr-4'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-slate-900">
                    {msg.autor || 'Participante'}
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    {formatMessageDateTime(msg.fecha_envio)}
                  </span>
                </div>
                <p className="text-slate-700 leading-relaxed whitespace-pre-line">
                  {msg.contenido_mensaje}
                </p>
              </div>
            );
          })
        )}
      </div>

      <form onSubmit={handleSendChat} className="pt-3 border-t border-slate-100 flex items-center gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Escribir al chat general..."
          className="flex-1 h-9 px-3 bg-slate-100 rounded-xl border border-slate-200 text-xs outline-none focus:bg-white focus:ring-2 focus:ring-indigo-600"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          className="h-9 px-3.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition-colors disabled:opacity-50"
        >
          {sending ? '...' : 'Enviar'}
        </button>
      </form>
    </aside>
  );
}