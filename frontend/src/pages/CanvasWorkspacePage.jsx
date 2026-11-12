import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { useCanvas } from '../context/CanvasContext';
import { useAuth } from '../context/AuthContext';
import StickyNoteCard from '../components/canvas/StickyNoteCard';
import LiveCursorsOverlay from '../components/canvas/LiveCursorsOverlay';
import CardCommentsDrawer from '../components/canvas/CardCommentsDrawer';
import SessionHistoryDrawer from '../components/drawers/SessionHistoryDrawer';

export default function CanvasWorkspacePage() {
  const { boardId } = useParams();
  const { user } = useAuth();
  const { cards, loadingCards, loadCards, addCard, toggleCardLock, activeCollaborators } = useCanvas();
  
  const [selectedCard, setSelectedCard] = useState(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [isCreatingCard, setIsCreatingCard] = useState(false);
  const [newCardTitle, setNewCardTitle] = useState('');
  const [newCardContent, setNewCardContent] = useState('');

  useEffect(() => {
    if (boardId) loadCards(boardId);
  }, [boardId, loadCards]);

  const handleCreateCard = (e) => {
    e.preventDefault();
    if (!newCardTitle.trim()) return;

    addCard(boardId, {
      title: newCardTitle,
      content: newCardContent,
      author: user?.name || 'Usuario',
      x: Math.floor(Math.random() * 400) + 100, // Coordenada X aleatoria
      y: Math.floor(Math.random() * 300) + 100, // Coordenada Y aleatoria
      color: 'bg-emerald-50 border-emerald-200 text-emerald-950',
      tag: 'Aporte'
    });

    setIsCreatingCard(false);
    setNewCardTitle('');
    setNewCardContent('');
  };

  return (
    <div className="pt-16 w-full h-screen relative overflow-hidden bg-slate-50 canvas-dot-grid select-none">
      
      {/* Breadcrumb y Controles Superiores */}
      <div className="absolute top-20 left-8 right-8 z-20 flex items-center justify-between">
        <div className="bg-white/90 backdrop-blur-md px-4 py-2 rounded-xl border border-slate-200 shadow-sm flex items-center gap-2">
          <span className="material-symbols-outlined text-indigo-600 text-[18px]">folder_open</span>
          <span className="text-xs font-bold text-slate-900">Lienzo #{boardId}</span>
        </div>

        <div className="flex items-center gap-2">
          <button 
            onClick={() => setIsCreatingCard(true)}
            className="bg-emerald-600 text-white px-4 py-2 rounded-xl shadow-md hover:bg-emerald-700 transition-all flex items-center gap-2 text-xs font-bold"
          >
            <span className="material-symbols-outlined text-[18px]">add_comment</span>
            Agregar Tarjeta
          </button>
          
          <button
            onClick={() => setIsHistoryOpen(!isHistoryOpen)}
            className="bg-indigo-600 text-white px-4 py-2 rounded-xl shadow-md hover:bg-indigo-700 transition-all flex items-center gap-2 text-xs font-semibold"
          >
            <span className="material-symbols-outlined text-[18px]">history_edu</span>
            Analítica
          </button>
        </div>
      </div>

      {/* Formulario Inline para Crear Tarjeta Flotante */}
      {isCreatingCard && (
        <div className="absolute top-36 left-1/2 transform -translate-x-1/2 z-50 bg-white p-5 rounded-2xl shadow-2xl border border-slate-200 w-[400px]">
          <h3 className="font-bold text-slate-900 text-sm mb-3">Nueva Tarjeta de Apunte</h3>
          <form onSubmit={handleCreateCard} className="space-y-3">
            <input autoFocus type="text" placeholder="Título corto..." required value={newCardTitle} onChange={e => setNewCardTitle(e.target.value)} className="w-full h-9 px-3 rounded-lg border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-indigo-600" />
            <textarea placeholder="Contenido o explicación..." required value={newCardContent} onChange={e => setNewCardContent(e.target.value)} className="w-full h-20 p-3 rounded-lg border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-indigo-600 resize-none"></textarea>
            <div className="flex gap-2 justify-end">
              <button type="button" onClick={() => setIsCreatingCard(false)} className="px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-100 rounded-lg">Cancelar</button>
              <button type="submit" className="px-4 py-2 text-xs font-bold bg-indigo-600 text-white rounded-lg shadow-sm hover:bg-indigo-700">Publicar en Lienzo</button>
            </div>
          </form>
        </div>
      )}

      {/* Renderizado de Objetos en Lienzo */}
      <div className="relative w-full h-full">
        {loadingCards ? (
          <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 font-mono text-slate-400 text-sm">Sincronizando lienzo con MySQL...</div>
        ) : (
          cards.map((card) => (
            <StickyNoteCard
              key={card.id}
              card={card}
              onSelectCard={setSelectedCard}
              onToggleLock={toggleCardLock}
            />
          ))
        )}

        <LiveCursorsOverlay collaborators={activeCollaborators} />
      </div>

      {selectedCard && (
        <CardCommentsDrawer card={selectedCard} onClose={() => setSelectedCard(null)} />
      )}

      {isHistoryOpen && (
        <SessionHistoryDrawer onClose={() => setIsHistoryOpen(false)} />
      )}
    </div>
  );
}