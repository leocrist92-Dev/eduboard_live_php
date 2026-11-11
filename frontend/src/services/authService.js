import { apiRequest } from './apiClient';

export const authService = {
  login: (email, password) => apiRequest('/auth/login.php', 'POST', { email, password }),
  register: (name, email, password) => apiRequest('/auth/register.php', 'POST', { name, email, password }),
  recoverPassword: (email) => apiRequest('/auth/recover_password.php', 'POST', { email })
};