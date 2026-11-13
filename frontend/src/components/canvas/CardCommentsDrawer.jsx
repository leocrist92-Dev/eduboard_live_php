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

export default function CardCommentsDrawer({ boardId, card, onClose }) {
  const { user } = useAuth();
  const { subscribe, emitEvent } = useSocket();
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchComments = useCallback(async () => {
    if (!boardId || !card?.id) return;
    setLoading(true);
    setErrorMsg('');
    try {
      const response = await cardService.getCardComments(boardId, card.id);
      if (response.status === 'success' && Array.isArray(response.data)) {
        setComments(response.data);
      }
    } catch (err) {
      setErrorMsg(err.message || 'No se pudieron cargar los comentarios de la tarjeta.');
    } finally {
      setLoading(false);
    }
  }, [boardId, card?.id]);

  useEffect(() => {
    fetchComments();
  }, [fetchComments]);

  // Recibir comentarios nuevos de esta tarjeta en tiempo real
  useEffect(() => {
    const unsub = subscribe('CARD_COMMENT_ADDED', (msg) => {
      if (msg.boardId !== boardId || msg.cardId !== card?.id || !msg.comment) return;
      setComments((prev) => {
        if (prev.some((c) => c.id_mensaje === msg.comment.id_mensaje)) return prev;
        return [...prev, msg.comment];
      });
    });

    return () => unsub();
  }, [boardId, card?.id, subscribe]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!commentText.trim() || sending) return;

    const textToSend = commentText.trim();
    setSending(true);
    setErrorMsg('');

    try {
      const response = await cardService.addCardComment(boardId, card.id, textToSend);
      if (response.status === 'success') {
        setCommentText('');
        const newMsgObj = {
          id_mensaje: response.data?.id_mensaje || `tmp-${Date.now()}`,
          id_usuario: user?.id,
          autor: user?.name || 'Participante',
          contenido_mensaje: textToSend,
          fecha_envio: response.data?.fecha_envio || new Date().toISOString()
        };

        setComments((prev) => {
          if (prev.some((c) => c.id_mensaje === newMsgObj.id_mensaje)) return prev;
          return [...prev, newMsgObj];
        });

        // Notificar a los compañeros conectados en la sala
        emitEvent('CARD_COMMENT_ADDED', {
          boardId,
          cardId: card.id,
          comment: newMsgObj
        });
      } else {
        setErrorMsg(response.message || 'Error al guardar el comentario.');
      }
    } catch (err) {
      setErrorMsg(err.message || 'Error de conexión al enviar comentario.');
    } finally {
      setSending(false);
    }
  };

  return (
    <aside className="fixed top-16 right-0 w-full sm:w-96 h-[calc(100vh-4rem)] bg-white border-l border-slate-200 shadow-2xl z-40 p-5 flex flex-col">
      <div className="flex items-start justify-between pb-3.5 border-b border-slate-100 mb-3 gap-2">
        <div className="min-w-0">
          <span className="text-[10px] font-mono font-bold text-indigo-600 uppercase">
            Comentarios de Tarjeta
          </span>
          <h3 className="font-bold text-slate-900 text-sm truncate mt-0.5">
            {card.title}
          </h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 text-xs font-bold shrink-0"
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
            Cargando comentarios...
          </div>
        ) : comments.length === 0 ? (
          <div className="text-center py-8 px-4 bg-slate-50 rounded-xl border border-dashed border-slate-200">
            <p className="text-xs font-semibold text-slate-500">
              Sin comentarios todavía
            </p>
            <p className="text-[11px] text-slate-400 mt-1">
              Inicia el debate sobre esta tarjeta abajo.
            </p>
          </div>
        ) : (
          comments.map((msg) => (
            <div
              key={msg.id_mensaje}
              className="bg-slate-50 p-3 rounded-xl border border-slate-200/70"
            >
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-bold text-slate-900">
                  {msg.autor || user?.name || 'Participante'}
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {formatMessageDateTime(msg.fecha_envio)}
                </span>
              </div>
              <p className="text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                {msg.contenido_mensaje}
              </p>
            </div>
          ))
        )}
      </div>

      <form onSubmit={handleSend} className="pt-3 border-t border-slate-100 flex items-center gap-2">
        <input
          type="text"
          value={commentText}
          onChange={(e) => setCommentText(e.target.value)}
          placeholder="Comentar tarjeta..."
          className="flex-1 h-9 px-3 bg-slate-100 rounded-xl border border-slate-200 text-xs outline-none focus:bg-white focus:ring-2 focus:ring-indigo-600"
        />
        <button
          type="submit"
          disabled={sending || !commentText.trim()}
          className="h-9 px-3.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors disabled:opacity-50"
        >
          {sending ? '...' : 'Enviar'}
        </button>
      </form>
    </aside>
  );
}