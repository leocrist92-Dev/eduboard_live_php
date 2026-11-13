import React, { useState, useRef } from 'react';

const TAG_BADGE_MAP = {
  Aporte: 'bg-emerald-100 text-emerald-800',
  Pregunta: 'bg-amber-100 text-amber-800',
  Concepto: 'bg-sky-100 text-sky-800',
  Tema: 'bg-purple-100 text-purple-800',
  Observación: 'bg-rose-100 text-rose-800',
  'Fórmula / Teorema': 'bg-indigo-100 text-indigo-800',
  'Ejemplo Práctico': 'bg-teal-100 text-teal-800',
  Conclusión: 'bg-orange-100 text-orange-800'
};

export default function StickyNoteCard({
  card,
  onSelectCard,
  onToggleLock,
  onDelete,
  onUpdateContent,
  onMoveEnd
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(card.title || '');
  const [editContent, setEditContent] = useState(card.content || '');
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [saving, setSaving] = useState(false);

  // Estado local para arrastre fluido sin retraso
  const [dragPos, setDragPos] = useState(null);
  const draggingRef = useRef(false);

  const currentX = dragPos ? dragPos.x : card.x;
  const currentY = dragPos ? dragPos.y : card.y;

  const startDrag = (clientX, clientY) => {
    if (card.isLocked || isEditing) return;

    draggingRef.current = true;
    const startMouseX = clientX;
    const startMouseY = clientY;
    const originX = currentX;
    const originY = currentY;
    let latestX = originX;
    let latestY = originY;

    const handleMouseMove = (moveEvent) => {
      if (!draggingRef.current) return;
      latestX = Math.max(16, originX + (moveEvent.clientX - startMouseX));
      latestY = Math.max(76, originY + (moveEvent.clientY - startMouseY));
      setDragPos({ x: latestX, y: latestY });
    };

    const handleTouchMove = (touchEvent) => {
      if (!draggingRef.current || !touchEvent.touches[0]) return;
      const t = touchEvent.touches[0];
      latestX = Math.max(16, originX + (t.clientX - startMouseX));
      latestY = Math.max(76, originY + (t.clientY - startMouseY));
      setDragPos({ x: latestX, y: latestY });
    };

    const finishDrag = () => {
      if (!draggingRef.current) return;
      draggingRef.current = false;
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', finishDrag);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', finishDrag);
      setDragPos(null);
      if (latestX !== originX || latestY !== originY) {
        onMoveEnd(card.id, latestX, latestY);
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', finishDrag);
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', finishDrag);
  };

  const handleMouseDown = (e) => {
    if (e.button !== 0) return;
    if (e.target.closest('button') || e.target.closest('input') || e.target.closest('textarea')) {
      return;
    }
    startDrag(e.clientX, e.clientY);
  };

  const handleTouchStart = (e) => {
    if (e.target.closest('button') || e.target.closest('input') || e.target.closest('textarea')) {
      return;
    }
    if (e.touches[0]) {
      startDrag(e.touches[0].clientX, e.touches[0].clientY);
    }
  };

  const handleStartEdit = () => {
    setEditTitle(card.title || '');
    setEditContent(card.content || '');
    setIsEditing(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!editTitle.trim() || saving) return;
    setSaving(true);
    try {
      await onUpdateContent(card.id, editTitle.trim(), editContent.trim());
      setIsEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteClick = () => {
    if (confirmDelete) {
      onDelete(card.id);
    } else {
      setConfirmDelete(true);
      setTimeout(() => setConfirmDelete(false), 3000);
    }
  };

  const badgeStyle =
    card.badgeColor || TAG_BADGE_MAP[card.tag] || 'bg-white/80 text-slate-700';

  return (
    <div
      onMouseDown={handleMouseDown}
      onTouchStart={handleTouchStart}
      style={{
        left: `${currentX}px`,
        top: `${currentY}px`,
        zIndex: dragPos ? 35 : 10
      }}
      className={`absolute w-80 p-3.5 rounded-xl shadow-md hover:shadow-lg transition-shadow border select-none ${
        card.color || 'bg-amber-50 border-amber-200'
      } ${
        card.isLocked
          ? 'ring-2 ring-indigo-500/40 cursor-default'
          : 'cursor-grab active:cursor-grabbing'
      }`}
    >
      {/* Distribución Horizontal: Contenido a la Izquierda + Columna Vertical de Botones a la Derecha */}
      <div className="flex items-stretch justify-between gap-2.5">
        {/* PANEL IZQUIERDO: Etiqueta, Título, Contenido y Autor */}
        <div className="flex-1 min-w-0 flex flex-col justify-between">
          <div>
            {/* Cabecera compacta con etiqueta semántica */}
            <div className="flex items-center justify-between gap-1 mb-2">
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded font-mono truncate ${badgeStyle}`}>
                {card.tag || 'Aporte'}
              </span>
              {card.isLocked && (
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-600 text-white font-mono shrink-0">
                  Fijada
                </span>
              )}
            </div>

            {/* Vista de Edición o Vista Normal */}
            {isEditing ? (
              <form onSubmit={handleSave} className="space-y-2">
                <input
                  type="text"
                  required
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full h-7 px-2 text-xs font-bold rounded border border-slate-300 bg-white outline-none focus:ring-1 focus:ring-indigo-600"
                />
                <textarea
                  required
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="w-full h-20 text-xs p-2 rounded border border-slate-300 bg-white outline-none resize-none focus:ring-1 focus:ring-indigo-600"
                />
                <div className="flex justify-end gap-1.5">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-2 py-1 text-[10px] font-bold text-slate-600 bg-white/80 rounded hover:bg-white"
                  >
                    Cancelar
                  </button>
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-2.5 py-1 text-[10px] font-bold bg-indigo-600 text-white rounded hover:bg-indigo-700"
                  >
                    {saving ? '...' : 'Guardar'}
                  </button>
                </div>
              </form>
            ) : (
              <>
                <h4 className="font-bold text-slate-900 text-sm leading-snug mb-1 break-words">
                  {card.title}
                </h4>
                <p className="text-xs text-slate-700 leading-relaxed mb-2.5 whitespace-pre-line break-words">
                  {card.content}
                </p>
              </>
            )}
          </div>

          {/* Pie de Tarjeta Compacto */}
          <div className="flex items-center justify-between text-[10px] text-slate-500 font-mono pt-1.5 border-t border-black/10">
            <span className="truncate">Por: {card.author}</span>
            {!card.isLocked && <span className="text-[9px] text-slate-400">Arrastrable</span>}
          </div>
        </div>

        {/* PANEL DERECHO: Columna Vertical de Botones de Arriba a Abajo */}
        <div className="w-8 shrink-0 flex flex-col items-center justify-start gap-1.5 pl-1.5 border-l border-black/10">
          {/* 1. Editar */}
          {!card.isLocked && (
            <button
              type="button"
              onClick={handleStartEdit}
              className="w-7 h-7 rounded-lg bg-white/80 hover:bg-indigo-600 text-slate-600 hover:text-white flex items-center justify-center shadow-xs transition-colors"
              title="Editar tarjeta"
            >
              <span className="material-symbols-outlined text-[15px]">edit</span>
            </button>
          )}

          {/* 2. Fijar / Desfijar */}
          <button
            type="button"
            onClick={() => onToggleLock(card.id)}
            className={`w-7 h-7 rounded-lg flex items-center justify-center shadow-xs transition-colors ${
              card.isLocked
                ? 'bg-amber-400 text-slate-950 hover:bg-amber-300'
                : 'bg-white/80 text-slate-600 hover:bg-amber-100 hover:text-amber-800'
            }`}
            title={card.isLocked ? 'Desfijar para mover o editar' : 'Fijar tarjeta docente'}
          >
            <span className="material-symbols-outlined text-[15px]">push_pin</span>
          </button>

          {/* 3. Comentarios / Debate de Tarjeta */}
          <button
            type="button"
            onClick={() => onSelectCard(card)}
            className="w-7 h-7 rounded-lg bg-white/80 hover:bg-indigo-600 text-indigo-600 hover:text-white flex items-center justify-center shadow-xs transition-colors"
            title="Comentarios de la tarjeta"
          >
            <span className="material-symbols-outlined text-[15px]">forum</span>
          </button>

          {/* 4. Eliminar */}
          {!card.isLocked && (
            <button
              type="button"
              onClick={handleDeleteClick}
              className={`w-7 h-7 rounded-lg flex items-center justify-center shadow-xs transition-colors ${
                confirmDelete
                  ? 'bg-rose-600 text-white animate-pulse'
                  : 'bg-white/80 text-slate-500 hover:bg-rose-600 hover:text-white'
              }`}
              title={confirmDelete ? 'Clic de nuevo para confirmar borrado' : 'Eliminar tarjeta'}
            >
              <span className="material-symbols-outlined text-[15px]">
                {confirmDelete ? 'warning' : 'delete'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}