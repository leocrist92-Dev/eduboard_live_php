import { apiRequest } from './apiClient';

export const auditService = {
  getLogs: (filters = {}) => apiRequest('/audit/logs.php', 'GET')
};