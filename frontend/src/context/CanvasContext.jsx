import React, { createContext, useContext, useState } from 'react';

const CanvasContext = createContext(null);

export const CanvasProvider = ({ children }) => {
  const [cards, setCards] = useState([
    {
      id: 'c-1',
      title: 'Fórmulas Principales: Gradiente y Jacobiano',
      content: 'Definición de campo vectorial sobre R^n y operador nabla.',
      latex: '\\nabla f(x, y) = \\left( \\frac{\\partial f}{\\partial x}, \\frac{\\partial f}{\\partial y} \\right)',
      author: 'Dr. Roberto Silva',
      tag: 'Cátedra Inmutable',
      isLocked: true,
      color: 'bg-indigo-50 border-indigo-200 text-indigo-950',
      x: 60,
      y: 80,
      commentsCount: 3
    },
    {
      id: 'c-2',
      title: 'Duda sobre Derivadas Direccionales',
      content: '¿En el paso 3 se aplica la regla de la cadena multivariada?',
      author: 'Carlos Ruiz',
      tag: 'Duda Activa',
      isLocked: false,
      color: 'bg-amber-50 border-amber-200 text-amber-950',
      x: 420,
      y: 120,
      commentsCount: 2
    }
  ]);

  const [activeCollaborators] = useState([
    { id: 'usr_1', name: 'María Gómez', action: 'Escribiendo...', x: 580, y: 190 },
    { id: 'usr_2', name: 'Carlos Ruiz', action: 'Arrastrando...', x: 380, y: 420 }
  ]);

  const toggleCardLock = (cardId) => {
    setCards(prev => prev.map(c => c.id === cardId ? { ...c, isLocked: !c.isLocked } : c));
  };

  const moveCard = (cardId, x, y) => {
    setCards(prev => prev.map(c => c.id === cardId ? { ...c, x, y } : c));
  };

  return (
    <CanvasContext.Provider value={{ cards, setCards, activeCollaborators, toggleCardLock, moveCard }}>
      {children}
    </CanvasContext.Provider>
  );
};

export const useCanvas = () => useContext(CanvasContext);