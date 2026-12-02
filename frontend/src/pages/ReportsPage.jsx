import React, { useState, useEffect } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { boardService } from '../services/boardService';
import { reportService } from '../services/reportService';

export default function ReportsPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const preselectedBoardId = searchParams.get('boardId') || '';

  const [workspaces, setWorkspaces] = useState([]);
  const [selectedBoardId, setSelectedBoardId] = useState(preselectedBoardId);
  const [members, setMembers] = useState([]);

  const [reportType, setReportType] = useState('content'); // 'content' | 'activity'
  const [format, setFormat] = useState('xlsx'); // 'xlsx' | 'csv'
  const [selectedStudentId, setSelectedStudentId] = useState('');

  const [loadingBoards, setLoadingBoards] = useState(true);
  const [loadingMembers, setLoadingMembers] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [feedback, setFeedback] = useState(null);

  // Cargar la lista real de tableros/workspaces del docente desde MySQL
  useEffect(() => {
    let mounted = true;
    const loadWorkspaces = async () => {
      setLoadingBoards(true);
      try {
        const res = await boardService.getWorkspaces();
        if (!mounted) return;
        const list = Array.isArray(res.data) ? res.data : [];
        setWorkspaces(list);

        if (list.length > 0) {
          const exists = list.some((w) => w.id_tablero === preselectedBoardId);
          setSelectedBoardId(exists ? preselectedBoardId : list[0].id_tablero);
        }
      } catch (err) {
        if (mounted) {
          setFeedback({
            type: 'error',
            text: err.message || 'No se pudieron cargar los tableros disponibles.'
          });
        }
      } finally {
        if (mounted) setLoadingBoards(false);
      }
    };

    loadWorkspaces();
    return () => {
      mounted = false;
    };
  }, [preselectedBoardId]);

  // Cargar participantes del tablero seleccionado para permitir filtro individual
  useEffect(() => {
    if (!selectedBoardId) {
      setMembers([]);
      return;
    }

    let mounted = true;
    const loadMembers = async () => {
      setLoadingMembers(true);
      setSelectedStudentId('');
      try {
        const res = await boardService.getWorkspaceMembers(selectedBoardId);
        if (mounted && Array.isArray(res.data)) {
          setMembers(res.data);
        }
      } catch {
        if (mounted) setMembers([]);
      } finally {
        if (mounted) setLoadingMembers(false);
      }
    };

    loadMembers();
    return () => {
      mounted = false;
    };
  }, [selectedBoardId]);

  const handleDownload = async (e) => {
    e.preventDefault();
    if (!selectedBoardId || downloading) return;

    setDownloading(true);
    setFeedback(null);

    try {
      const downloadedFileName = await reportService.downloadReport({
        boardId: selectedBoardId,
        reportType,
        format,
        userId: reportType === 'activity' ? selectedStudentId : ''
      });

      setFeedback({
        type: 'success',
        text: `Reporte generado y descargado correctamente: ${downloadedFileName}`
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Ocurrió un error al generar el archivo con PhpSpreadsheet.'
      });
    } finally {
      setDownloading(false);
    }
  };

  const selectedBoardObj = workspaces.find((w) => w.id_tablero === selectedBoardId);

  return (
    <div className="pt-20 pb-16 px-6 sm:px-8 max-w-5xl mx-auto">
      {/* Encabezado */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-mono font-bold mb-2">
            <span className="material-symbols-outlined text-[15px]">table_view</span>
            PHPOFFICE / PHPSPREADSHEET ENGINE
          </span>
          <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
            Exportación de Reportes Académicos
          </h1>
          <p className="text-sm text-slate-500">
            Descarga los contenidos del lienzo o la trazabilidad de actividad de los estudiantes en Excel o CSV
          </p>
        </div>

        {selectedBoardId && (
          <button
            type="button"
            onClick={() => navigate(`/board/${selectedBoardId}/canvas`)}
            className="h-10 px-4 bg-white border border-slate-200 hover:border-indigo-300 text-slate-700 font-bold rounded-xl text-xs flex items-center gap-1.5 shadow-xs transition-colors"
          >
            <span className="material-symbols-outlined text-[17px] text-indigo-600">brush</span>
            <span>Ir al Lienzo Seleccionado</span>
          </button>
        )}
      </div>

      {/* Notificación de estado */}
      {feedback && (
        <div
          className={`mb-6 p-4 rounded-xl border text-xs font-semibold flex items-center justify-between gap-3 ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[18px]">
              {feedback.type === 'success' ? 'check_circle' : 'error'}
            </span>
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="font-bold underline shrink-0"
          >
            Cerrar
          </button>
        </div>
      )}

      {/* Formulario Principal de Configuración de Reporte */}
      <form
        onSubmit={handleDownload}
        className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 sm:p-8 space-y-7"
      >
        {/* PASO 1: Seleccionar Tablero / Workspace */}
        <div>
          <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
            1. Selecciona el Tablero o Workspace
          </label>
          {loadingBoards ? (
            <div className="h-11 px-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center text-xs font-mono text-slate-400">
              Cargando tableros desde MySQL...
            </div>
          ) : workspaces.length === 0 ? (
            <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-semibold">
              No tienes tableros disponibles para exportar. Crea un workspace primero.
            </div>
          ) : (
            <select
              value={selectedBoardId}
              onChange={(e) => setSelectedBoardId(e.target.value)}
              required
              className="w-full h-11 px-4 rounded-xl border border-slate-300 bg-white text-sm font-semibold text-slate-900 outline-none focus:ring-2 focus:ring-indigo-600"
            >
              {workspaces.map((ws) => (
                <option key={ws.id_tablero} value={ws.id_tablero}>
                  {ws.titulo} (ID: {ws.id_tablero})
                </option>
              ))}
            </select>
          )}
        </div>

        {/* PASO 2: Tipo de Reporte */}
        <div>
          <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5">
            2. Tipo de Reporte a Generar
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Opción A: Contenidos del Lienzo */}
            <button
              type="button"
              onClick={() => setReportType('content')}
              className={`p-5 rounded-2xl border-2 text-left transition-all flex flex-col justify-between ${
                reportType === 'content'
                  ? 'border-indigo-600 bg-indigo-50/50 shadow-xs'
                  : 'border-slate-200 bg-white hover:border-indigo-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center">
                    <span className="material-symbols-outlined text-[20px]">sticky_note_2</span>
                  </div>
                  {reportType === 'content' && (
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold font-mono">
                      SELECCIONADO
                    </span>
                  )}
                </div>
                <h3 className="font-bold text-slate-900 text-sm mb-1">
                  Contenidos de las Tarjetas en el Lienzo
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Exporta todas las tarjetas del tablero con su categoría semántica (Aporte, Pregunta, Tema, Concepto, etc.), título, desarrollo, fórmulas LaTeX, autor, correo, estado docente y conteo de comentarios.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-200/70 text-[11px] font-mono text-indigo-700 font-semibold">
                + Incluye hoja de Resumen por Categoría en Excel
              </div>
            </button>

            {/* Opción B: Actividad de Estudiantes */}
            <button
              type="button"
              onClick={() => setReportType('activity')}
              className={`p-5 rounded-2xl border-2 text-left transition-all flex flex-col justify-between ${
                reportType === 'activity'
                  ? 'border-indigo-600 bg-indigo-50/50 shadow-xs'
                  : 'border-slate-200 bg-white hover:border-indigo-300'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center">
                    <span className="material-symbols-outlined text-[20px]">history_edu</span>
                  </div>
                  {reportType === 'activity' && (
                    <span className="px-2.5 py-0.5 rounded-full bg-indigo-600 text-white text-[10px] font-bold font-mono">
                      SELECCIONADO
                    </span>
                  )}
                </div>
                <h3 className="font-bold text-slate-900 text-sm mb-1">
                  Actividad de Estudiantes (Tarjetas y Comentarios)
                </h3>
                <p className="text-xs text-slate-600 leading-relaxed">
                  Exporta cronológicamente todo lo que cada estudiante ha escrito: tarjetas creadas en el lienzo, comentarios dentro de debates de tarjetas y mensajes en sala, con fechas exactas y nombres.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-slate-200/70 text-[11px] font-mono text-emerald-700 font-semibold">
                + Incluye hoja de Métricas por Estudiante en Excel
              </div>
            </button>
          </div>
        </div>

        {/* Filtro Opcional por Estudiante (Solo visible en Actividad de Estudiantes) */}
        {reportType === 'activity' && (
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Filtrar por Estudiante / Participante (Opcional)
            </label>
            <select
              value={selectedStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              disabled={loadingMembers}
              className="w-full h-10 px-3 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-600"
            >
              <option value="">
                {loadingMembers
                  ? 'Cargando participantes...'
                  : `Todos los participantes del tablero (${members.length})`}
              </option>
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} — {m.email} ({m.role})
                </option>
              ))}
            </select>
          </div>
        )}

        {/* PASO 3: Formato de Salida (Excel .xlsx vs CSV .csv) */}
        <div>
          <label className="block text-xs font-bold text-slate-800 uppercase tracking-wider mb-2.5">
            3. Formato de Descarga
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <button
              type="button"
              onClick={() => setFormat('xlsx')}
              className={`p-4 rounded-xl border-2 flex items-center gap-3.5 text-left transition-all ${
                format === 'xlsx'
                  ? 'border-emerald-600 bg-emerald-50/50'
                  : 'border-slate-200 hover:border-emerald-300'
              }`}
            >
              <div className="w-10 h-10 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-mono font-bold text-xs shrink-0">
                .XLSX
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Libro de Microsoft Excel</h4>
                <p className="text-[11px] text-slate-500">
                  Múltiples hojas, encabezados con estilo, ancho autoajustado y resumen estadístico.
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setFormat('csv')}
              className={`p-4 rounded-xl border-2 flex items-center gap-3.5 text-left transition-all ${
                format === 'csv'
                  ? 'border-indigo-600 bg-indigo-50/50'
                  : 'border-slate-200 hover:border-indigo-300'
              }`}
            >
              <div className="w-10 h-10 rounded-lg bg-slate-800 text-white flex items-center justify-center font-mono font-bold text-xs shrink-0">
                .CSV
              </div>
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Archivo CSV (UTF-8 con BOM)</h4>
                <p className="text-[11px] text-slate-500">
                  Tabla plana delimitada por punto y coma (;), lista para analítica o importación.
                </p>
              </div>
            </button>
          </div>
        </div>

        {/* Resumen y Botón de Descarga */}
        <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-4">
          <div className="text-xs text-slate-500">
            Tablero seleccionado:{' '}
            <strong className="text-slate-900">
              {selectedBoardObj ? selectedBoardObj.titulo : 'Ninguno'}
            </strong>
          </div>

          <button
            type="submit"
            disabled={!selectedBoardId || downloading}
            className="h-11 px-6 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md text-sm flex items-center gap-2 transition-colors disabled:opacity-50"
          >
            <span className="material-symbols-outlined text-[20px]">download</span>
            <span>
              {downloading
                ? 'Generando con PhpSpreadsheet...'
                : `Descargar Reporte en ${format.toUpperCase()}`}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}