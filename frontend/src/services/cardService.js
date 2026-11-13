import { apiRequest } from './apiClient';

export const cardService = {
  // Tarjetas CRUD y Posición
  getCards: (boardId) =>
    apiRequest(`/cards/manage.php?board_id=${encodeURIComponent(boardId)}`, 'GET'),

  createCard: (boardId, cardData) =>
    apiRequest('/cards/manage.php', 'POST', { board_id: boardId, ...cardData }),

  updateCard: (cardId, title, content) =>
    apiRequest('/cards/manage.php', 'PUT', { card_id: cardId, title, content }),

  deleteCard: (cardId) =>
    apiRequest(`/cards/manage.php?card_id=${encodeURIComponent(cardId)}`, 'DELETE', { card_id: cardId }),

  moveCard: (cardId, x, y) =>
    apiRequest('/cards/move.php', 'PUT', { card_id: cardId, x, y }),

  lockCard: (cardId, isLocked) =>
    apiRequest('/cards/lock.php', 'PUT', { card_id: cardId, is_locked: isLocked }),

  updateTag: (cardId, tag, color) =>
    apiRequest('/cards/tag.php', 'PUT', { card_id: cardId, tag, color }),

  // Comentarios por Tarjeta (Debate)
  getCardComments: (boardId, cardId) =>
    apiRequest(
      `/comments/index.php?board_id=${encodeURIComponent(boardId)}&card_id=${encodeURIComponent(cardId)}`,
      'GET'
    ),

  addCardComment: (boardId, cardId, content) =>
    apiRequest('/comments/index.php', 'POST', {
      board_id: boardId,
      card_id: cardId,
      content
    }),

  // Chat General del Tablero / Sala
  getBoardChat: (boardId) =>
    apiRequest(`/comments/index.php?board_id=${encodeURIComponent(boardId)}`, 'GET'),

  sendBoardChat: (boardId, content) =>
    apiRequest('/comments/index.php', 'POST', {
      board_id: boardId,
      content
    }),

  // Historial y Analítica Docente
  getHistory: (boardId = '') =>
    apiRequest(`/boards/history.php?board_id=${encodeURIComponent(boardId)}`, 'GET')
};