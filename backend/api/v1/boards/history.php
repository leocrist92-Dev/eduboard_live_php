<?php
// backend/api/v1/boards/history.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../middleware/auth_middleware.php';

$currentUser = authenticateUser();
$boardId = trim($_GET['board_id'] ?? '');

$db = (new Database())->getConnection();

try {
    if (!empty($boardId)) {
        $stmt = $db->prepare("
            SELECT 
                a.id_log,
                a.accion,
                a.entidad_afectada,
                a.detalle_json,
                a.fecha_evento,
                COALESCE(u.nombre_completo, 'Sistema') AS actor_nombre
            FROM Auditoria_Historial a
            LEFT JOIN Usuarios u ON a.id_usuario = u.id_usuario
            WHERE a.detalle_json LIKE :board_filter
               OR a.entidad_afectada IN ('Elementos_Lienzo', 'Mensajes_Chat', 'Tableros')
            ORDER BY a.fecha_evento DESC
            LIMIT 40
        ");
        $stmt->execute([':board_filter' => '%' . $boardId . '%']);
    } else {
        $stmt = $db->prepare("
            SELECT 
                a.id_log,
                a.accion,
                a.entidad_afectada,
                a.detalle_json,
                a.fecha_evento,
                COALESCE(u.nombre_completo, 'Sistema') AS actor_nombre
            FROM Auditoria_Historial a
            LEFT JOIN Usuarios u ON a.id_usuario = u.id_usuario
            ORDER BY a.fecha_evento DESC
            LIMIT 40
        ");
        $stmt->execute();
    }

    $history = $stmt->fetchAll();
    sendJsonResponse(200, "success", "Historial cronológico cargado.", $history);
} catch (PDOException $e) {
    sendJsonResponse(500, "error", "Error SQL al consultar historial: " . $e->getMessage());
}
?>