import { apiRequest } from './apiClient';

export const cardService = {
  getCards: (boardId) => apiRequest(`/cards/manage.php?board_id=${boardId}`, 'GET'),
  createCard: (boardId, cardData) => apiRequest('/cards/manage.php', 'POST', { board_id: boardId, ...cardData }),
  moveCard: (cardId, x, y) => apiRequest('/cards/move.php', 'PUT', { card_id: cardId, x, y }),
  lockCard: (cardId, isLocked) => apiRequest('/cards/lock.php', 'PUT', { card_id: cardId, is_locked: isLocked })
};