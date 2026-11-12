import { apiRequest } from './apiClient';

export const boardService = {
  // WORKSPACES
  getWorkspaces: () => apiRequest('/workspaces/list.php', 'GET'), // O usa el fallback si el endpoint no existe aún
  createWorkspace: (title, code) => apiRequest('/workspaces/create.php', 'POST', { title, code }),
  joinWorkspace: (workspaceId) => apiRequest('/workspaces/join.php', 'POST', { workspace_id: workspaceId }),

  // NUEVO: Obtener miembros reales del workspace
  getWorkspaceMembers: (workspaceId) => apiRequest(`/workspaces/members.php?workspace_id=${workspaceId}`, 'GET'),
  expelMember: (workspaceId, userId) => apiRequest('/workspaces/expel.php', 'POST', { workspace_id: workspaceId, target_user_id: userId }),
  
  // BOARDS (TABLEROS)
  getBoards: (workspaceId) => apiRequest(`/boards/index.php?workspace_id=${workspaceId}`, 'GET'),
  createBoard: (workspaceId, title, desc) => apiRequest('/boards/index.php', 'POST', { workspace_id: workspaceId, titulo: title, descripcion: desc }),
  archiveBoard: (boardId) => apiRequest('/boards/archive.php', 'PUT', { board_id: boardId })
};