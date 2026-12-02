const API_HOST = window.location.hostname || 'localhost';
const API_PROJECT_PATH = '/tablero_de_estudio_en_tiempo_real/backend/api/v1';
const API_BASE_URL =
  import.meta.env.VITE_API_URL ||
  `${window.location.protocol}//${API_HOST}${encodeURI(API_PROJECT_PATH)}`;

export const reportService = {
  /**
   * Descarga un reporte en formato Excel (.xlsx) o CSV (.csv) desde PHP (PhpSpreadsheet)
   * enviando el token JWT en la cabecera Authorization y procesando el Blob binario.
   */
  async downloadReport({ boardId, reportType = 'content', format = 'xlsx', userId = '' }) {
    const token = localStorage.getItem('eduboard_token');
    const params = new URLSearchParams({
      board_id: boardId,
      report_type: reportType,
      format
    });

    if (userId) {
      params.append('user_id', userId);
    }

    const url = `${API_BASE_URL}/reports/export.php?${params.toString()}`;

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Authorization: token ? `Bearer ${token}` : ''
      },
      mode: 'cors'
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorMessage = `Error HTTP ${response.status} al generar el reporte.`;
      try {
        const parsed = JSON.parse(errorText);
        if (parsed.message) {
          errorMessage = parsed.message;
        }
      } catch {
        // Mantener mensaje HTTP por defecto si la respuesta no es JSON
      }
      throw new Error(errorMessage);
    }

    // Extraer el nombre de archivo enviado por PHP en Content-Disposition
    const disposition = response.headers.get('Content-Disposition') || '';
    const match = disposition.match(/filename="?([^"]+)"?/i);
    const defaultExt = format === 'csv' ? 'csv' : 'xlsx';
    const fileName = match?.[1] || `reporte_${reportType}_${boardId}.${defaultExt}`;

    const blob = await response.blob();
    const downloadUrl = window.URL.createObjectURL(blob);

    const anchor = document.createElement('a');
    anchor.href = downloadUrl;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();

    setTimeout(() => {
      window.URL.revokeObjectURL(downloadUrl);
    }, 1500);

    return fileName;
  }
};