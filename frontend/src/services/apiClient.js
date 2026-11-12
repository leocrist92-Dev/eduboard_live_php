const API_BASE_URL = 'http://localhost/tablero_de_estudio_en_tiempo_real/backend/api/v1';

export async function apiRequest(endpoint, method = 'GET', bodyData = null) {
  const token = localStorage.getItem('eduboard_token');

  const headers = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = { method, headers };

  if (bodyData && (method === 'POST' || method === 'PUT' || method === 'PATCH')) {
    config.body = JSON.stringify(bodyData);
  }

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, config);
    const jsonResult = await response.json();

    if (!response.ok) {
      if (response.status === 401) {
        localStorage.removeItem('eduboard_token');
        localStorage.removeItem('eduboard_user');
        window.location.href = '/login';
      }
      throw new Error(jsonResult.message || 'Error en la petición API.');
    }

    return jsonResult;
  } catch (error) {
    console.warn(`Fallback local [${endpoint}]:`, error.message);
    return { status: 'simulated', data: bodyData };
  }
}