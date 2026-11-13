import React, { createContext, useContext, useState, useCallback, useEffect, useRef } from 'react';
import { cardService } from '../services/cardService';
import { useSocket } from './SocketContext';

const CanvasContext = createContext(null);

export const CanvasProvider = ({ children }) => {
  const [cards, setCards] = useState([]);
  const [loadingCards, setLoadingCards] = useState(false);

  const activeBoardIdRef = useRef(null);
  const { subscribe, emitEvent } = useSocket();

  // Suscripción a eventos en tiempo real provenientes de otros compañeros en la sala
  useEffect(() => {
    const unsubCreated = subscribe('CARD_CREATED', (msg) => {
      if (msg.boardId !== activeBoardIdRef.current || !msg.card) return;
      setCards((prev) => {
        if (prev.some((c) => c.id === msg.card.id)) return prev;
        return [...prev, msg.card];
      });
    });

    const unsubUpdated = subscribe('CARD_UPDATED', (msg) => {
      if (msg.boardId !== activeBoardIdRef.current || !msg.cardId) return;
      setCards((prev) =>
        prev.map((c) =>
          c.id === msg.cardId ? { ...c, title: msg.title, content: msg.content } : c
        )
      );
    });

    const unsubMoved = subscribe('CARD_MOVED', (msg) => {
      if (msg.boardId !== activeBoardIdRef.current || !msg.cardId) return;
      setCards((prev) =>
        prev.map((c) =>
          c.id === msg.cardId ? { ...c, x: Number(msg.x), y: Number(msg.y) } : c
        )
      );
    });

    const unsubLocked = subscribe('CARD_LOCKED', (msg) => {
      if (msg.boardId !== activeBoardIdRef.current || !msg.cardId) return;
      setCards((prev) =>
        prev.map((c) =>
          c.id === msg.cardId ? { ...c, isLocked: Boolean(msg.isLocked) } : c
        )
      );
    });

    const unsubDeleted = subscribe('CARD_DELETED', (msg) => {
      if (msg.boardId !== activeBoardIdRef.current || !msg.cardId) return;
      setCards((prev) => prev.filter((c) => c.id !== msg.cardId));
    });

    return () => {
      unsubCreated();
      unsubUpdated();
      unsubMoved();
      unsubLocked();
      unsubDeleted();
    };
  }, [subscribe]);

  const loadCards = useCallback(async (boardId) => {
    activeBoardIdRef.current = boardId;
    setLoadingCards(true);
    try {
      const response = await cardService.getCards(boardId);
      if (Array.isArray(response.data)) {
        const formattedCards = response.data.map((c, idx) => {
          const props =
            typeof c.propiedades_json === 'string'
              ? JSON.parse(c.propiedades_json || '{}')
              : c.propiedades_json || {};

          return {
            id: c.id_elemento,
            title: c.titulo || props.title || 'Sin título',
            content: c.contenido_texto || props.content || '',
            latex: c.contenido_latex || props.latex || null,
            author: c.autor_nombre || props.author || 'Usuario',
            tag: props.tag || 'Aporte',
            badgeColor: props.badgeColor || 'bg-emerald-100 text-emerald-800',
            isLocked: Boolean(props.is_locked),
            color: props.color || 'bg-emerald-50/95 border-emerald-200',
            x: Number(props.x ?? 60 + (idx % 3) * 350),
            y: Number(props.y ?? 95 + Math.floor(idx / 3) * 230)
          };
        });
        setCards(formattedCards);
      }
    } catch (error) {
      console.error('Error cargando tarjetas:', error);
    } finally {
      setLoadingCards(false);
    }
  }, []);

  const addCard = async (boardId, cardData) => {
    const response = await cardService.createCard(boardId, cardData);
    if (response.status === 'success' && response.data?.id_elemento) {
      const newCard = {
        id: response.data.id_elemento,
        ...cardData,
        isLocked: false
      };
      setCards((prev) => [...prev, newCard]);

      // Difundir nueva tarjeta a los demás compañeros en tiempo real
      emitEvent('CARD_CREATED', { boardId, card: newCard });
      return newCard;
    }
    throw new Error(response.message || 'No se pudo guardar la tarjeta en MySQL.');
  };

  const updateCard = async (cardId, newTitle, newContent) => {
    const previousCards = [...cards];
    setCards((prev) =>
      prev.map((c) =>
        c.id === cardId ? { ...c, title: newTitle, content: newContent } : c
      )
    );
    try {
      await cardService.updateCard(cardId, newTitle, newContent);
      emitEvent('CARD_UPDATED', {
        boardId: activeBoardIdRef.current,
        cardId,
        title: newTitle,
        content: newContent
      });
    } catch (error) {
      setCards(previousCards);
      throw error;
    }
  };

  const moveCardPosition = async (cardId, newX, newY) => {
    const roundedX = Math.max(16, Math.round(newX));
    const roundedY = Math.max(76, Math.round(newY));

    setCards((prev) =>
      prev.map((c) =>
        c.id === cardId ? { ...c, x: roundedX, y: roundedY } : c
      )
    );

    try {
      await cardService.moveCard(cardId, roundedX, roundedY);
      emitEvent('CARD_MOVED', {
        boardId: activeBoardIdRef.current,
        cardId,
        x: roundedX,
        y: roundedY
      });
    } catch (error) {
      console.error('Error guardando nueva posición en MySQL:', error);
    }
  };

  const deleteCard = async (cardId) => {
    const previousCards = [...cards];
    setCards((prev) => prev.filter((c) => c.id !== cardId));
    try {
      await cardService.deleteCard(cardId);
      emitEvent('CARD_DELETED', {
        boardId: activeBoardIdRef.current,
        cardId
      });
    } catch (error) {
      setCards(previousCards);
      throw error;
    }
  };

  const toggleCardLock = async (cardId) => {
    const card = cards.find((c) => c.id === cardId);
    if (!card) return;

    const nextLocked = !card.isLocked;
    setCards((prev) =>
      prev.map((c) => (c.id === cardId ? { ...c, isLocked: nextLocked } : c))
    );
    try {
      await cardService.lockCard(cardId, nextLocked);
      emitEvent('CARD_LOCKED', {
        boardId: activeBoardIdRef.current,
        cardId,
        isLocked: nextLocked
      });
    } catch (error) {
      setCards((prev) =>
        prev.map((c) => (c.id === cardId ? { ...c, isLocked: card.isLocked } : c))
      );
      console.error('Error cambiando bloqueo de tarjeta:', error);
    }
  };

  return (
    <CanvasContext.Provider
      value={{
        cards,
        loadingCards,
        loadCards,
        addCard,
        updateCard,
        moveCardPosition,
        deleteCard,
        toggleCardLock
      }}
    >
      {children}
    </CanvasContext.Provider>
  );
};

export const useCanvas = () => useContext(CanvasContext);