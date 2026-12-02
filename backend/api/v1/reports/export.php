<?php
// backend/api/v1/reports/export.php

declare(strict_types=1);

require_once __DIR__ . '/../../../config/cors.php';
require_once __DIR__ . '/../../../config/database.php';
require_once __DIR__ . '/../../../helpers/response.php';
require_once __DIR__ . '/../../../helpers/audit_logger.php';
require_once __DIR__ . '/../../../middleware/auth_middleware.php';

// Exponer cabecera Content-Disposition para que React lea el nombre del archivo
header("Access-Control-Expose-Headers: Content-Disposition");

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'GET') {
    sendJsonResponse(405, "error", "Método HTTP no permitido. Se requiere GET.");
}

// 1. Validar autenticación JWT
$currentUser = authenticateUser();

// 2. Verificar autoload de Composer y PhpOffice\PhpSpreadsheet
$autoloadCandidates = [
    __DIR__ . '/../../../vendor/autoload.php',
    __DIR__ . '/../../../../vendor/autoload.php'
];

$autoloadLoaded = false;
foreach ($autoloadCandidates as $candidate) {
    if (file_exists($candidate)) {
        require_once $candidate;
        $autoloadLoaded = true;
        break;
    }
}

if (!$autoloadLoaded || !class_exists(\PhpOffice\PhpSpreadsheet\Spreadsheet::class)) {
    sendJsonResponse(
        500,
        "error",
        "La librería phpoffice/phpspreadsheet no está instalada. Ejecuta 'composer require phpoffice/phpspreadsheet' dentro de backend/."
    );
}

use PhpOffice\PhpSpreadsheet\Spreadsheet;
use PhpOffice\PhpSpreadsheet\Writer\Xlsx;
use PhpOffice\PhpSpreadsheet\Writer\Csv;
use PhpOffice\PhpSpreadsheet\Cell\DataType;
use PhpOffice\PhpSpreadsheet\Cell\Coordinate;
use PhpOffice\PhpSpreadsheet\Style\Fill;
use PhpOffice\PhpSpreadsheet\Style\Alignment;
use PhpOffice\PhpSpreadsheet\Style\Border;

// 3. Validar parámetros de entrada
$boardId      = trim((string)($_GET['board_id'] ?? ''));
$reportType   = trim((string)($_GET['report_type'] ?? 'content')); // 'content' | 'activity'
$format       = strtolower(trim((string)($_GET['format'] ?? 'xlsx'))); // 'xlsx' | 'csv'
$filterUserId = trim((string)($_GET['user_id'] ?? ''));

if ($boardId === '') {
    sendJsonResponse(400, "error", "El parámetro board_id es obligatorio.");
}

if (!in_array($reportType, ['content', 'activity'], true)) {
    sendJsonResponse(400, "error", "Tipo de reporte inválido. Valores permitidos: 'content' o 'activity'.");
}

if (!in_array($format, ['xlsx', 'csv'], true)) {
    sendJsonResponse(400, "error", "Formato inválido. Valores permitidos: 'xlsx' o 'csv'.");
}

// Funciones auxiliares de limpieza y estilo
function sanitizeSlug(string $text): string {
    $clean = preg_replace('/[^a-zA-Z0-9_-]+/', '_', strtolower(trim($text)));
    $clean = trim((string)$clean, '_');
    return $clean !== '' ? substr($clean, 0, 40) : 'tablero';
}

function writeSafeRow(
    \PhpOffice\PhpSpreadsheet\Worksheet\Worksheet $sheet,
    int $rowIndex,
    array $values,
    bool $wrapText = true
): void {
    foreach ($values as $idx => $val) {
        $colLetter = Coordinate::stringFromColumnIndex($idx + 1);
        $coord = $colLetter . $rowIndex;
        $strValue = (string)($val ?? '');
        $sheet->setCellValueExplicit($coord, $strValue, DataType::TYPE_STRING);
    }

    $lastCol = Coordinate::stringFromColumnIndex(count($values));
    $sheet->getStyle("A{$rowIndex}:{$lastCol}{$rowIndex}")->applyFromArray([
        'borders' => [
            'allBorders' => [
                'borderStyle' => Border::BORDER_THIN,
                'color'       => ['rgb' => 'E2E8F0']
            ]
        ],
        'alignment' => [
            'vertical' => Alignment::VERTICAL_TOP,
            'wrapText' => $wrapText
        ]
    ]);
}

function styleHeaderRow(
    \PhpOffice\PhpSpreadsheet\Worksheet\Worksheet $sheet,
    array $headers
): void {
    foreach ($headers as $idx => $headerText) {
        $colLetter = Coordinate::stringFromColumnIndex($idx + 1);
        $sheet->setCellValueExplicit("{$colLetter}1", $headerText, DataType::TYPE_STRING);
        $sheet->getColumnDimension($colLetter)->setAutoSize(true);
    }

    $lastCol = Coordinate::stringFromColumnIndex(count($headers));
    $sheet->getStyle("A1:{$lastCol}1")->applyFromArray([
        'font' => [
            'bold'  => true,
            'color' => ['rgb' => 'FFFFFF'],
            'size'  => 11
        ],
        'fill' => [
            'fillType'   => Fill::FILL_SOLID,
            'startColor' => ['rgb' => '4F46E5'] // Indigo-600
        ],
        'alignment' => [
            'horizontal' => Alignment::HORIZONTAL_LEFT,
            'vertical'   => Alignment::VERTICAL_CENTER
        ],
        'borders' => [
            'allBorders' => [
                'borderStyle' => Border::BORDER_THIN,
                'color'       => ['rgb' => '3730A3']
            ]
        ]
    ]);
    $sheet->getRowDimension(1)->setRowHeight(26);
}

$db = (new Database())->getConnection();

try {
    // 4. Verificar que el tablero exista
    $stmtBoard = $db->prepare("SELECT id_tablero, titulo FROM Tableros WHERE id_tablero = :bid LIMIT 1");
    $stmtBoard->execute([':bid' => $boardId]);
    $board = $stmtBoard->fetch();

    if (!$board) {
        sendJsonResponse(404, "error", "El tablero seleccionado no existe.");
    }

    $boardTitle = (string)$board['titulo'];
    $spreadsheet = new Spreadsheet();
    $spreadsheet->getProperties()
        ->setCreator('EduBoard Live')
        ->setTitle("Reporte Académico - {$boardTitle}")
        ->setSubject($reportType === 'content' ? 'Contenidos del Lienzo' : 'Actividad de Estudiantes');

    $mainSheet = $spreadsheet->getActiveSheet();

    // ========================================================================
    // REPORTE 1: CONTENIDOS DE LAS TARJETAS EN EL LIENZO
    // ========================================================================
    if ($reportType === 'content') {
        $mainSheet->setTitle('Contenidos Lienzo');

        $headers = [
            'ID Elemento',
            'Tablero / Espacio',
            'Categoría / Tipo',
            'Título de la Tarjeta',
            'Contenido / Desarrollo',
            'Expresión LaTeX',
            'Autor',
            'Correo Institucional',
            'Estado Docente',
            'Comentarios en Hilo',
            'Posición (X, Y)',
            'Fecha de Creación'
        ];
        styleHeaderRow($mainSheet, $headers);

        $stmtCards = $db->prepare("
            SELECT 
                e.id_elemento,
                e.id_tablero,
                e.id_creador,
                e.tipo_elemento,
                e.propiedades_json,
                u.nombre_completo AS autor_nombre,
                u.correo_electronico AS autor_correo,
                (
                    SELECT COUNT(*) 
                    FROM Mensajes_Chat mc 
                    WHERE mc.id_tablero = e.id_tablero 
                      AND mc.contenido_mensaje LIKE CONCAT('[CARD:', e.id_elemento, '] %')
                ) AS total_comentarios,
                (
                    SELECT a.fecha_evento 
                    FROM Auditoria_Historial a 
                    WHERE a.accion = 'CARD_CREATED' 
                      AND JSON_UNQUOTE(JSON_EXTRACT(a.detalle_json, '$.card_id')) = e.id_elemento
                    ORDER BY a.fecha_evento ASC 
                    LIMIT 1
                ) AS fecha_creacion
            FROM Elementos_Lienzo e
            LEFT JOIN Usuarios u ON e.id_creador = u.id_usuario
            WHERE e.id_tablero = :board_id
            ORDER BY e.id_elemento ASC
        ");
        $stmtCards->execute([':board_id' => $boardId]);
        $cards = $stmtCards->fetchAll();

        $rowIndex = 2;
        $categoryStats = [];

        foreach ($cards as $card) {
            $props = json_decode((string)($card['propiedades_json'] ?? '{}'), true);
            if (!is_array($props)) {
                $props = [];
            }

            $tag      = (string)($props['tag'] ?? 'Aporte');
            $title    = (string)($props['title'] ?? 'Sin título');
            $content  = (string)($props['content'] ?? '');
            $latex    = (string)($props['latex'] ?? '');
            $author   = (string)($card['autor_nombre'] ?? ($props['author'] ?? 'Usuario'));
            $email    = (string)($card['autor_correo'] ?? 'N/A');
            $isLocked = !empty($props['is_locked']) ? 'Fijada (Docente)' : 'Editable';
            $comments = (string)($card['total_comentarios'] ?? '0');
            $posX     = (int)($props['x'] ?? 0);
            $posY     = (int)($props['y'] ?? 0);
            $created  = (string)($card['fecha_creacion'] ?? 'No registrada');

            $categoryStats[$tag] = ($categoryStats[$tag] ?? 0) + 1;

            writeSafeRow($mainSheet, $rowIndex, [
                $card['id_elemento'],
                $boardTitle,
                $tag,
                $title,
                $content,
                $latex !== '' ? $latex : 'N/A',
                $author,
                $email,
                $isLocked,
                $comments,
                "({$posX}, {$posY})",
                $created
            ]);
            $rowIndex++;
        }

        // Ajustar ancho máximo razonable para columnas de texto largo
        $mainSheet->getColumnDimension('D')->setAutoSize(false);
        $mainSheet->getColumnDimension('D')->setWidth(32);
        $mainSheet->getColumnDimension('E')->setAutoSize(false);
        $mainSheet->getColumnDimension('E')->setWidth(55);

        // Hoja 2: Resumen por Categoría (Solo para formato Excel .xlsx)
        if ($format === 'xlsx') {
            $summarySheet = $spreadsheet->createSheet();
            $summarySheet->setTitle('Resumen por Categoría');
            styleHeaderRow($summarySheet, ['Categoría / Etiqueta', 'Cantidad de Tarjetas']);

            $sRow = 2;
            foreach ($categoryStats as $catName => $count) {
                writeSafeRow($summarySheet, $sRow, [$catName, (string)$count], false);
                $sRow++;
            }
            writeSafeRow($summarySheet, $sRow, ['TOTAL TARJETAS EN LIENZO', (string)count($cards)], false);
            $summarySheet->getStyle("A{$sRow}:B{$sRow}")->getFont()->setBold(true);
            $spreadsheet->setActiveSheetIndex(0);
        }
    }

    // ========================================================================
    // REPORTE 2: ACTIVIDAD DE ESTUDIANTES (TARJETAS + COMENTARIOS + CHAT)
    // ========================================================================
    if ($reportType === 'activity') {
        $mainSheet->setTitle('Actividad Estudiantes');

        $headers = [
            'Fecha y Hora',
            'Estudiante / Participante',
            'Correo Institucional',
            'Rol en Tablero',
            'Tipo de Actividad',
            'Tarjeta / Contexto',
            'Categoría',
            'Contenido Escrito'
        ];
        styleHeaderRow($mainSheet, $headers);

        // A. Mapear tarjetas actuales del tablero (para contexto de comentarios y aportes)
        $stmtAllCards = $db->prepare("
            SELECT 
                e.id_elemento,
                e.id_creador,
                e.propiedades_json,
                u.nombre_completo AS autor_nombre,
                u.correo_electronico AS autor_correo,
                COALESCE(r.nombre_rol, 'Estudiante') AS rol_nombre,
                (
                    SELECT a.fecha_evento 
                    FROM Auditoria_Historial a 
                    WHERE a.accion = 'CARD_CREATED' 
                      AND JSON_UNQUOTE(JSON_EXTRACT(a.detalle_json, '$.card_id')) = e.id_elemento
                    ORDER BY a.fecha_evento ASC 
                    LIMIT 1
                ) AS fecha_creacion
            FROM Elementos_Lienzo e
            LEFT JOIN Usuarios u ON e.id_creador = u.id_usuario
            LEFT JOIN Participantes_Tablero pt ON pt.id_usuario = e.id_creador AND pt.id_tablero = e.id_tablero
            LEFT JOIN Roles_Sistema r ON pt.id_rol = r.id_rol
            WHERE e.id_tablero = :board_id
        ");
        $stmtAllCards->execute([':board_id' => $boardId]);
        $allCardsRows = $stmtAllCards->fetchAll();

        $cardTitleMap = [];
        $activities = [];

        foreach ($allCardsRows as $cRow) {
            $props = json_decode((string)($cRow['propiedades_json'] ?? '{}'), true);
            if (!is_array($props)) {
                $props = [];
            }

            $cTitle   = (string)($props['title'] ?? 'Tarjeta sin título');
            $cContent = (string)($props['content'] ?? '');
            $cTag     = (string)($props['tag'] ?? 'Aporte');
            $cardTitleMap[$cRow['id_elemento']] = $cTitle;

            // Si se filtró por un estudiante específico, omitir los demás
            if ($filterUserId !== '' && $cRow['id_creador'] !== $filterUserId) {
                continue;
            }

            $activities[] = [
                'timestamp' => (string)($cRow['fecha_creacion'] ?? '1970-01-01 00:00:00'),
                'display_ts'=> (string)($cRow['fecha_creacion'] ?? 'No registrada'),
                'user_id'   => (string)($cRow['id_creador'] ?? ''),
                'user_name' => (string)($cRow['autor_nombre'] ?? ($props['author'] ?? 'Participante')),
                'user_email'=> (string)($cRow['autor_correo'] ?? 'N/A'),
                'role'      => (string)($cRow['rol_nombre'] ?? 'Estudiante'),
                'type'      => 'Tarjeta en Lienzo',
                'context'   => $cTitle,
                'category'  => $cTag,
                'text'      => $cContent !== '' ? "{$cTitle}: {$cContent}" : $cTitle
            ];
        }

        // B. Obtener comentarios en tarjetas y mensajes de chat del tablero
        $sqlMessages = "
            SELECT 
                m.id_mensaje,
                m.id_usuario,
                m.contenido_mensaje,
                m.fecha_envio,
                u.nombre_completo AS autor_nombre,
                u.correo_electronico AS autor_correo,
                COALESCE(r.nombre_rol, 'Estudiante') AS rol_nombre
            FROM Mensajes_Chat m
            LEFT JOIN Usuarios u ON m.id_usuario = u.id_usuario
            LEFT JOIN Participantes_Tablero pt ON pt.id_usuario = m.id_usuario AND pt.id_tablero = m.id_tablero
            LEFT JOIN Roles_Sistema r ON pt.id_rol = r.id_rol
            WHERE m.id_tablero = :board_id
        ";
        $paramsMsg = [':board_id' => $boardId];

        if ($filterUserId !== '') {
            $sqlMessages .= " AND m.id_usuario = :uid";
            $paramsMsg[':uid'] = $filterUserId;
        }

        $sqlMessages .= " ORDER BY m.fecha_envio ASC";
        $stmtMsgs = $db->prepare($sqlMessages);
        $stmtMsgs->execute($paramsMsg);
        $msgRows = $stmtMsgs->fetchAll();

        foreach ($msgRows as $mRow) {
            $rawMsg = (string)($mRow['contenido_mensaje'] ?? '');
            $actType = 'Mensaje en Chat de Sala';
            $context = 'Sala General';
            $category = 'Chat Sala';
            $cleanText = $rawMsg;

            // Detectar si es comentario vinculado a una tarjeta: [CARD:uuid] texto
            if (preg_match('/^\[CARD:([^\]]+)\]\s*(.*)$/s', $rawMsg, $matches)) {
                $targetCardId = $matches[1];
                $cleanText    = $matches[2];
                $actType      = 'Comentario en Tarjeta';
                $category     = 'Debate';
                $context      = $cardTitleMap[$targetCardId] ?? "Tarjeta #{$targetCardId}";
            }

            $activities[] = [
                'timestamp' => (string)$mRow['fecha_envio'],
                'display_ts'=> (string)$mRow['fecha_envio'],
                'user_id'   => (string)($mRow['id_usuario'] ?? ''),
                'user_name' => (string)($mRow['autor_nombre'] ?? 'Participante'),
                'user_email'=> (string)($mRow['autor_correo'] ?? 'N/A'),
                'role'      => (string)($mRow['rol_nombre'] ?? 'Estudiante'),
                'type'      => $actType,
                'context'   => $context,
                'category'  => $category,
                'text'      => $cleanText
            ];
        }

        // Ordenar cronológicamente todas las intervenciones
        usort($activities, static fn(array $a, array $b): int => strcmp($a['timestamp'], $b['timestamp']));

        $rowIndex = 2;
        $studentSummary = [];

        foreach ($activities as $act) {
            writeSafeRow($mainSheet, $rowIndex, [
                $act['display_ts'],
                $act['user_name'],
                $act['user_email'],
                $act['role'],
                $act['type'],
                $act['context'],
                $act['category'],
                $act['text']
            ]);
            $rowIndex++;

            // Acumular métricas por estudiante para la hoja de resumen
            $key = $act['user_id'] !== '' ? $act['user_id'] : $act['user_name'];
            if (!isset($studentSummary[$key])) {
                $studentSummary[$key] = [
                    'name'     => $act['user_name'],
                    'email'    => $act['user_email'],
                    'role'     => $act['role'],
                    'cards'    => 0,
                    'comments' => 0,
                    'chats'    => 0,
                    'last_ts'  => $act['display_ts']
                ];
            }

            if ($act['type'] === 'Tarjeta en Lienzo') {
                $studentSummary[$key]['cards']++;
            } elseif ($act['type'] === 'Comentario en Tarjeta') {
                $studentSummary[$key]['comments']++;
            } else {
                $studentSummary[$key]['chats']++;
            }
            $studentSummary[$key]['last_ts'] = $act['display_ts'];
        }

        $mainSheet->getColumnDimension('F')->setAutoSize(false);
        $mainSheet->getColumnDimension('F')->setWidth(30);
        $mainSheet->getColumnDimension('H')->setAutoSize(false);
        $mainSheet->getColumnDimension('H')->setWidth(55);

        // Hoja 2: Resumen Estadístico por Estudiante (Solo para Excel .xlsx)
        if ($format === 'xlsx') {
            $summarySheet = $spreadsheet->createSheet();
            $summarySheet->setTitle('Resumen por Estudiante');
            styleHeaderRow($summarySheet, [
                'Estudiante / Participante',
                'Correo Institucional',
                'Rol',
                'Tarjetas Creadas',
                'Comentarios en Tarjetas',
                'Mensajes en Chat',
                'Total Intervenciones',
                'Última Actividad'
            ]);

            $sRow = 2;
            foreach ($studentSummary as $st) {
                $total = $st['cards'] + $st['comments'] + $st['chats'];
                writeSafeRow($summarySheet, $sRow, [
                    $st['name'],
                    $st['email'],
                    $st['role'],
                    (string)$st['cards'],
                    (string)$st['comments'],
                    (string)$st['chats'],
                    (string)$total,
                    $st['last_ts']
                ], false);
                $sRow++;
            }
            $spreadsheet->setActiveSheetIndex(0);
        }
    }

    // 5. Registrar auditoría WORM de exportación
    logAuditEvent($currentUser['user_id'], 'REPORT_EXPORTED', 'Tableros', [
        'board_id'       => $boardId,
        'board_title'    => $boardTitle,
        'report_type'    => $reportType,
        'format'         => $format,
        'filter_user_id' => $filterUserId !== '' ? $filterUserId : 'ALL'
    ]);

    // 6. Construir nombre de archivo y transmitir binario limpio
    $typeSlug = $reportType === 'content' ? 'contenidos' : 'actividad_estudiantes';
    $boardSlug = sanitizeSlug($boardTitle);
    $dateStamp = date('Y-m-d');
    $fileName = "reporte_{$typeSlug}_{$boardSlug}_{$dateStamp}.{$format}";

    if (ob_get_length()) {
        ob_end_clean();
    }

    if ($format === 'xlsx') {
        header('Content-Type: application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
        header('Content-Disposition: attachment; filename="' . $fileName . '"');
        header('Cache-Control: max-age=0');

        $writer = new Xlsx($spreadsheet);
        $writer->save('php://output');
    } else {
        header('Content-Type: text/csv; charset=UTF-8');
        header('Content-Disposition: attachment; filename="' . $fileName . '"');
        header('Cache-Control: max-age=0');

        $writer = new Csv($spreadsheet);
        $writer->setDelimiter(';');
        $writer->setEnclosure('"');
        $writer->setLineEnding("\r\n");
        $writer->setSheetIndex(0);
        $writer->setUseBOM(true);
        $writer->save('php://output');
    }

    $spreadsheet->disconnectWorksheets();
    unset($spreadsheet);
    exit();
} catch (\Throwable $e) {
    if (ob_get_length()) {
        ob_end_clean();
    }
    sendJsonResponse(500, "error", "Error al generar el reporte: " . $e->getMessage());
}
?>