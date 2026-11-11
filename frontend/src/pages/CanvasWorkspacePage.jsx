import React, { useState } from 'react';
import { useCanvas } from '../context/CanvasContext';
import StickyNoteCard from '../components/canvas/StickyNoteCard';
import LiveCursorsOverlay from '../components/canvas/LiveCursorsOverlay';
import CardCommentsDrawer from '../components/canvas/CardCommentsDrawer';
import SessionHistoryDrawer from '../components/drawers/SessionHistoryDrawer';

export default function CanvasWorkspacePage() {
  const { cards, toggleCardLock, activeCollaborators } = useCanvas();
  const [selectedCard, setSelectedCard] = useState(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);

  return (
    <div className="pt-16 w-full h-screen relative overflow-hidden bg-slate-50 canvas-dot-grid select-none">
      {/* Breadcrumb Contextual Superior */}
      <div className="absolute top-20 left-8 right-8 z-10 flex items-center justify-between">
        <div className="bg-white/90 backdrop-blur-md px-4 py-2 rounded-xl border border-slate-200 shadow-sm flex items-center gap-2">
          <span className="material-symbols-outlined text-indigo-600 text-[18px]">folder_open</span>
          <span className="text-xs text-slate-500 font-medium">Espacios / Cálculo Multivariado /</span>
          <span className="text-xs font-bold text-slate-900">Lienzo #b74e</span>
        </div>

        <button
          onClick={() => setIsHistoryOpen(!isHistoryOpen)}
          className="bg-indigo-600 text-white px-4 py-2 rounded-xl shadow-md hover:bg-indigo-700 transition-all flex items-center gap-2 text-xs font-semibold"
        >
          <span className="material-symbols-outlined text-[18px]">history_edu</span>
          Historial y Analítica Docente
        </button>
      </div>

      {/* Renderizado de Objetos en Lienzo */}
      <div className="relative w-full h-full">
        {cards.map((card) => (
          <StickyNoteCard
            key={card.id}
            card={card}
            onSelectCard={setSelectedCard}
            onToggleLock={toggleCardLock}
          />
        ))}

        {/* Cursores Flotantes de Colaboradores */}
        <LiveCursorsOverlay collaborators={activeCollaborators} />
      </div>

      {/* Panel Lateral de Comentarios */}
      {selectedCard && (
        <CardCommentsDrawer card={selectedCard} onClose={() => setSelectedCard(null)} />
      )}

      {/* Panel Lateral de Historial y Analítica */}
      {isHistoryOpen && (
        <SessionHistoryDrawer onClose={() => setIsHistoryOpen(false)} />
      )}
    </div>
  );
}