import { apiRequest } from './apiClient';

export const boardService = {
  getWorkspaces: () => apiRequest('/workspaces/list.php', 'GET'),
  getBoards: (workspaceId) => apiRequest(`/boards/index.php?workspace_id=${workspaceId}`, 'GET'),
  createBoard: (workspaceId, boardData) => apiRequest('/boards/index.php', 'POST', { workspace_id: workspaceId, ...boardData }),
  expelMember: (workspaceId, userId) => apiRequest('/workspaces/expel.php', 'POST', { workspace_id: workspaceId, target_user_id: userId })
};