import React, { createContext, useContext, useState, useCallback } from 'react';
import { cardService } from '../services/cardService';

const CanvasContext = createContext(null);

export const CanvasProvider = ({ children }) => {
  const [cards, setCards] = useState([]);
  const [loadingCards, setLoadingCards] = useState(false);
  const [activeCollaborators] = useState([
    { id: 'usr_1', name: 'María Gómez', action: 'Escribiendo...', x: 580, y: 190 }
  ]);

  // CARGAR TARJETAS DESDE PHP
  const loadCards = useCallback(async (boardId) => {
    setLoadingCards(true);
    try {
      const response = await cardService.getCards(boardId);
      if (response.data) {
        // Mapear los datos de MySQL al formato del Frontend
        const formattedCards = response.data.map(c => ({
          id: c.id_elemento,
          title: c.titulo || 'Nota',
          content: c.contenido_texto || '...',
          latex: c.contenido_latex,
          author: c.autor_nombre || 'Usuario',
          isLocked: c.propiedades_json?.is_locked || false,
          color: c.propiedades_json?.color || 'bg-amber-50 border-amber-200',
          x: c.propiedades_json?.x || 100,
          y: c.propiedades_json?.y || 100,
        }));
        setCards(formattedCards);
      }
    } catch (error) {
      console.error('Error cargando tarjetas:', error);
    } finally {
      setLoadingCards(false);
    }
  }, []);

  // CREAR TARJETA EN PHP Y ACTUALIZAR ESTADO
  const addCard = async (boardId, cardData) => {
    try {
      const response = await cardService.createCard(boardId, cardData);
      if (response.status === 'success' || response.status === 'simulated') {
        const newCard = {
          id: response.data?.id_elemento || `new-c-${Date.now()}`,
          ...cardData,
          isLocked: false
        };
        setCards(prev => [...prev, newCard]);
      }
    } catch (error) {
      console.error('Error creando tarjeta:', error);
    }
  };

  // BLOQUEAR TARJETA (PIN DOCENTE)
  const toggleCardLock = async (cardId) => {
    const card = cards.find(c => c.id === cardId);
    if (!card) return;
    
    // Actualización Optimista (UI primero)
    setCards(prev => prev.map(c => c.id === cardId ? { ...c, isLocked: !c.isLocked } : c));
    
    try {
      await cardService.lockCard(cardId, !card.isLocked);
    } catch (error) {
      // Revertir en caso de error
      setCards(prev => prev.map(c => c.id === cardId ? { ...c, isLocked: card.isLocked } : c));
      console.error('Error bloqueando tarjeta:', error);
    }
  };

  // MOVER TARJETA (DRAG & DROP)
  const moveCard = async (cardId, x, y) => {
    setCards(prev => prev.map(c => c.id === cardId ? { ...c, x, y } : c));
    try {
      await cardService.moveCard(cardId, x, y);
    } catch (error) {
      console.error('Error moviendo tarjeta:', error);
    }
  };

  return (
    <CanvasContext.Provider value={{ cards, setCards, loadingCards, loadCards, addCard, activeCollaborators, toggleCardLock, moveCard }}>
      {children}
    </CanvasContext.Provider>
  );
};

export const useCanvas = () => useContext(CanvasContext);