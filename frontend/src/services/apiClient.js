//const API_BASE_URL = 'http://localhost/tablero_de_estudio_en_tiempo_real/backend/api/v1';
const API_HOST = window.location.hostname || 'localhost';
const API_PROJECT_PATH = '/tablero_de_estudio_en_tiempo_real/backend/api/v1';
const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  `${window.location.protocol}//${API_HOST}${encodeURI(API_PROJECT_PATH)}`;

export async function apiRequest(endpoint, method = 'GET', bodyData = null) {
  const token = localStorage.getItem('eduboard_token');
  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json'
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = { method, headers };
  if (bodyData && (method === 'POST' || method === 'PUT' || method === 'PATCH' || method === 'DELETE')) {
    config.body = JSON.stringify(bodyData);
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    const rawText = await response.text();

    let jsonResult = {};
    if (rawText) {
      try {
        jsonResult = JSON.parse(rawText);
      } catch {
        throw new Error(`Respuesta inválida del servidor PHP (HTTP ${response.status}).`);
      }
    }

    if (!response.ok) {
      if (response.status === 401 && window.location.pathname !== '/login') {
        localStorage.removeItem('eduboard_token');
        localStorage.removeItem('eduboard_user');
        window.location.href = '/login';
      }
      throw new Error(jsonResult.message || `Error HTTP ${response.status} en el servidor.`);
    }

    return jsonResult;
  } catch (error) {
    console.error(`API Error [${endpoint}]:`, error.message);
    throw error;
  }
}