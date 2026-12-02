import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useCanvas } from '../context/CanvasContext';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import StickyNoteCard from '../components/canvas/StickyNoteCard';
import LiveCursorsOverlay from '../components/canvas/LiveCursorsOverlay';
import CardCommentsDrawer from '../components/canvas/CardCommentsDrawer';
import BoardChatDrawer from '../components/canvas/BoardChatDrawer';
import SessionHistoryDrawer from '../components/drawers/SessionHistoryDrawer';

const CARD_CATEGORIES = [
  {
    tag: 'Aporte',
    color: 'bg-emerald-50 border-emerald-300',
    badgeColor: 'bg-emerald-100 text-emerald-800',
    dot: 'bg-emerald-500'
  },
  {
    tag: 'Pregunta',
    color: 'bg-amber-50 border-amber-300',
    badgeColor: 'bg-amber-100 text-amber-800',
    dot: 'bg-amber-500'
  },
  {
    tag: 'Concepto',
    color: 'bg-sky-50 border-sky-300',
    badgeColor: 'bg-sky-100 text-sky-800',
    dot: 'bg-sky-500'
  },
  {
    tag: 'Tema',
    color: 'bg-purple-50 border-purple-300',
    badgeColor: 'bg-purple-100 text-purple-800',
    dot: 'bg-purple-500'
  },
  {
    tag: 'Observación',
    color: 'bg-rose-50 border-rose-300',
    badgeColor: 'bg-rose-100 text-rose-800',
    dot: 'bg-rose-500'
  },
  {
    tag: 'Fórmula / Teorema',
    color: 'bg-indigo-50 border-indigo-300',
    badgeColor: 'bg-indigo-100 text-indigo-800',
    dot: 'bg-indigo-500'
  },
  {
    tag: 'Ejemplo Práctico',
    color: 'bg-teal-50 border-teal-300',
    badgeColor: 'bg-teal-100 text-teal-800',
    dot: 'bg-teal-500'
  },
  {
    tag: 'Conclusión',
    color: 'bg-orange-50 border-orange-300',
    badgeColor: 'bg-orange-100 text-orange-800',
    dot: 'bg-orange-500'
  }
];

export default function CanvasWorkspacePage() {
  const { boardId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { joinBoard, leaveBoard, emitEvent, subscribe } = useSocket();
  const {
    cards,
    loadingCards,
    loadCards,
    addCard,
    updateCard,
    moveCardPosition,
    deleteCard,
    toggleCardLock
  } = useCanvas();

  const [selectedCard, setSelectedCard] = useState(null);
  const [isBoardChatOpen, setIsBoardChatOpen] = useState(false);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  const [isCreatingCard, setIsCreatingCard] = useState(false);
  const [newCardTitle, setNewCardTitle] = useState('');
  const [newCardContent, setNewCardContent] = useState('');
  const [selectedCategory, setSelectedCategory] = useState(CARD_CATEGORIES[0]);
  const [savingCard, setSavingCard] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Cursores remotos en tiempo real (HU-011)
  const [remoteCursors, setRemoteCursors] = useState({});
  const canvasScrollRef = useRef(null);
  const lastCursorSentRef = useRef(0);

  useEffect(() => {
    if (boardId) {
      loadCards(boardId);
      joinBoard(boardId);
    }
    return () => {
      leaveBoard();
    };
  }, [boardId, loadCards, joinBoard, leaveBoard]);

  // Escuchar movimientos y salidas de cursores de compañeros
  useEffect(() => {
    const unsubCursorMove = subscribe('CURSOR_MOVE', (msg) => {
      if (msg.boardId !== boardId || !msg.senderId) return;
      setRemoteCursors((prev) => ({
        ...prev,
        [msg.senderId]: {
          id: msg.senderId,
          name: msg.senderName || 'Compañero',
          x: Number(msg.x ?? 100),
          y: Number(msg.y ?? 100),
          action: msg.action || '',
          updatedAt: Date.now()
        }
      }));
    });

    const unsubCursorLeft = subscribe('CURSOR_LEFT', (msg) => {
      if (!msg.userId) return;
      setRemoteCursors((prev) => {
        const copy = { ...prev };
        delete copy[msg.userId];
        return copy;
      });
    });

    const cleanupTimer = setInterval(() => {
      const now = Date.now();
      setRemoteCursors((prev) => {
        let changed = false;
        const next = { ...prev };
        Object.keys(next).forEach((uid) => {
          if (now - next[uid].updatedAt > 8000) {
            delete next[uid];
            changed = true;
          }
        });
        return changed ? next : prev;
      });
    }, 5000);

    return () => {
      unsubCursorMove();
      unsubCursorLeft();
      clearInterval(cleanupTimer);
    };
  }, [boardId, subscribe]);

  // Emitir posición del puntero con throttling a 30 FPS (33ms)
  const handleCanvasMouseMove = (e) => {
    const now = performance.now();
    if (now - lastCursorSentRef.current < 33) return;
    lastCursorSentRef.current = now;

    const container = canvasScrollRef.current;
    const scrollX = container ? container.scrollLeft : 0;
    const scrollY = container ? container.scrollTop : 0;

    emitEvent('CURSOR_MOVE', {
      boardId,
      x: Math.round(e.clientX + scrollX),
      y: Math.round(e.clientY + scrollY),
      action: isCreatingCard ? 'Escribiendo...' : ''
    });
  };

  const handleCreateCard = async (e) => {
    e.preventDefault();
    if (!newCardTitle.trim() || savingCard) return;

    setSavingCard(true);
    setErrorMsg('');

    const offsetIndex = cards.length;
    const initialX = 60 + (offsetIndex % 3) * 350;
    const initialY = 105 + Math.floor(offsetIndex / 3) * 220;

    try {
      await addCard(boardId, {
        title: newCardTitle.trim(),
        content: newCardContent.trim(),
        author: user?.name || 'Usuario',
        x: initialX,
        y: initialY,
        tag: selectedCategory.tag,
        color: selectedCategory.color,
        badgeColor: selectedCategory.badgeColor
      });

      setIsCreatingCard(false);
      setNewCardTitle('');
      setNewCardContent('');
      setSelectedCategory(CARD_CATEGORIES[0]);
    } catch (err) {
      setErrorMsg(err.message || 'Error al guardar la tarjeta en MySQL.');
    } finally {
      setSavingCard(false);
    }
  };

  const handleDeleteCard = async (cardId) => {
    setErrorMsg('');
    try {
      await deleteCard(cardId);
      if (selectedCard?.id === cardId) {
        setSelectedCard(null);
      }
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo eliminar la tarjeta.');
    }
  };

  const handleUpdateCard = async (cardId, newTitle, newContent) => {
    setErrorMsg('');
    try {
      await updateCard(cardId, newTitle, newContent);
      if (selectedCard?.id === cardId) {
        setSelectedCard((prev) =>
          prev ? { ...prev, title: newTitle, content: newContent } : null
        );
      }
    } catch (err) {
      setErrorMsg(err.message || 'No se pudo actualizar la tarjeta.');
    }
  };

  return (
    <div
      ref={canvasScrollRef}
      onMouseMove={handleCanvasMouseMove}
      className="pt-16 w-full h-screen relative overflow-auto bg-slate-50 canvas-dot-grid select-none"
    >
      {/* Barra Flotante Superior de Acciones del Lienzo */}
      <div className="fixed top-20 left-6 right-6 z-30 flex flex-wrap items-center justify-between gap-3 pointer-events-none">
        <div className="bg-white/95 backdrop-blur-md px-4 py-2 rounded-xl border border-slate-200 shadow-sm flex items-center gap-2 pointer-events-auto">
          <span className="material-symbols-outlined text-indigo-600 text-[18px]">dashboard</span>
          <span className="text-xs font-bold text-slate-900">Lienzo #{boardId}</span>
          <span className="text-[11px] font-mono text-slate-400">
            • {cards.length} {cards.length === 1 ? 'tarjeta' : 'tarjetas'} (Arrastra para mover)
          </span>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          <button
            type="button"
            onClick={() => navigate(`/reports?boardId=${encodeURIComponent(boardId)}`)}
            className="bg-white hover:bg-emerald-50 text-slate-700 hover:text-emerald-700 border border-slate-200 hover:border-emerald-200 px-3.5 py-2 rounded-xl shadow-sm font-bold flex items-center gap-1.5 text-xs transition-colors"
            title="Exportar reporte en Excel o CSV"
          >
            <span className="material-symbols-outlined text-[18px] text-emerald-600">table_view</span>
            <span>Reportes</span>
          </button>

          <button
            type="button"
            onClick={() => navigate(`/workspace/${boardId}/members`)}
            className="bg-white hover:bg-indigo-50 text-slate-700 hover:text-indigo-700 border border-slate-200 hover:border-indigo-200 px-3.5 py-2 rounded-xl shadow-sm font-bold flex items-center gap-1.5 text-xs transition-colors"
            title="Vincular estudiantes y profesores al tablero"
          >
            <span className="material-symbols-outlined text-[18px] text-indigo-600">group_add</span>
            <span>Participantes</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSelectedCard(null);
              setIsBoardChatOpen((prev) => !prev);
            }}
            className="bg-white hover:bg-indigo-50 text-indigo-700 border border-indigo-200 px-3.5 py-2 rounded-xl shadow-sm font-bold flex items-center gap-1.5 text-xs transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">chat</span>
            <span>Chat de Sala</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setErrorMsg('');
              setIsCreatingCard((prev) => !prev);
            }}
            className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-xl shadow-md font-bold flex items-center gap-1.5 text-xs transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">add</span>
            <span>Agregar Tarjeta</span>
          </button>
        </div>
      </div>

      {/* Mensaje de Error si ocurre */}
      {errorMsg && (
        <div className="fixed top-36 left-1/2 -translate-x-1/2 z-50 bg-rose-50 border border-rose-200 text-rose-700 px-4 py-2.5 rounded-xl shadow-lg text-xs font-semibold flex items-center gap-3">
          <span>{errorMsg}</span>
          <button
            type="button"
            onClick={() => setErrorMsg('')}
            className="font-bold underline"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Modal Flotante para Crear Tarjeta con Selector de Categoría y Color */}
      {isCreatingCard && (
        <div className="fixed top-36 left-1/2 -translate-x-1/2 z-40 bg-white p-5 rounded-2xl shadow-2xl border border-slate-200 w-[92%] max-w-md">
          <h3 className="font-bold text-slate-900 text-sm mb-3">
            Nueva Tarjeta en el Lienzo
          </h3>

          <form onSubmit={handleCreateCard} className="space-y-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1.5">
                Tipo de Tarjeta (Color automático)
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {CARD_CATEGORIES.map((cat) => {
                  const isSelected = selectedCategory.tag === cat.tag;
                  return (
                    <button
                      key={cat.tag}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`px-2.5 py-1.5 rounded-lg border text-left text-xs font-semibold flex items-center gap-2 transition-all ${
                        isSelected
                          ? `${cat.color} ring-2 ring-indigo-600 text-slate-900`
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-white'
                      }`}
                    >
                      <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${cat.dot}`}></span>
                      <span className="truncate">{cat.tag}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Título
              </label>
              <input
                autoFocus
                type="text"
                placeholder="Ej: Definición o pregunta clave..."
                required
                value={newCardTitle}
                onChange={(e) => setNewCardTitle(e.target.value)}
                className="w-full h-9 px-3 rounded-lg border border-slate-300 outline-none text-sm focus:ring-2 focus:ring-indigo-600"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 uppercase mb-1">
                Contenido
              </label>
              <textarea
                placeholder="Escribe el desarrollo de la idea..."
                required
                value={newCardContent}
                onChange={(e) => setNewCardContent(e.target.value)}
                className="w-full h-24 p-2.5 rounded-lg border border-slate-300 outline-none text-sm resize-none focus:ring-2 focus:ring-indigo-600"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsCreatingCard(false)}
                className="px-3.5 py-1.5 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingCard}
                className="px-4 py-1.5 text-xs font-bold bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 disabled:opacity-50"
              >
                {savingCard ? 'Guardando...' : 'Crear Tarjeta'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Área Amplia 2D del Lienzo */}
      <div className="relative min-w-[1800px] min-h-[1200px]">
        {loadingCards && (
          <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 font-mono text-slate-400 text-sm bg-white/90 px-4 py-2 rounded-xl border border-slate-200">
            Cargando lienzo...
          </div>
        )}

        {cards.map((card) => (
          <StickyNoteCard
            key={card.id}
            card={card}
            onSelectCard={(c) => {
              setIsBoardChatOpen(false);
              setSelectedCard(c);
            }}
            onToggleLock={toggleCardLock}
            onDelete={handleDeleteCard}
            onUpdateContent={handleUpdateCard}
            onMoveEnd={moveCardPosition}
          />
        ))}

        {/* Capa de Cursores en Tiempo Real */}
        <LiveCursorsOverlay collaborators={Object.values(remoteCursors)} />
      </div>

      {/* Barra Inferior Desplegable para Historial */}
      {!isHistoryOpen && (
        <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-30">
          <button
            type="button"
            onClick={() => setIsHistoryOpen(true)}
            className="bg-slate-900 hover:bg-indigo-600 text-white px-5 py-2.5 rounded-full shadow-xl flex items-center gap-2 text-xs font-bold transition-colors"
          >
            <span className="material-symbols-outlined text-[18px]">keyboard_arrow_up</span>
            <span>Ver Historial y Analítica Docente</span>
          </button>
        </div>
      )}

      {isHistoryOpen && (
        <SessionHistoryDrawer
          boardId={boardId}
          cardsCount={cards.length}
          onClose={() => setIsHistoryOpen(false)}
        />
      )}

      {/* Drawer de Comentarios Individuales de Tarjeta */}
      {selectedCard && (
        <CardCommentsDrawer
          boardId={boardId}
          card={selectedCard}
          onClose={() => setSelectedCard(null)}
        />
      )}

      {/* Drawer de Chat General del Tablero */}
      {isBoardChatOpen && (
        <BoardChatDrawer
          boardId={boardId}
          onClose={() => setIsBoardChatOpen(false)}
        />
      )}
    </div>
  );
}