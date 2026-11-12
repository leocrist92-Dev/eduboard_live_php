<?php
// backend/api/v1/boards/archive.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../helpers/audit_logger.php';
require_once '../../../middleware/auth_middleware.php';

if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
    sendJsonResponse(405, "error", "Método HTTP no permitido.");
}

$currentUser = authenticateUser();
$input = json_decode(file_get_contents("php://input"), true) ?? [];
$boardId = $input['board_id'] ?? '';

if (empty($boardId)) {
    sendJsonResponse(400, "error", "Identificador de tablero requerido.");
}

$db = (new Database())->getConnection();
$stmt = $db->prepare("UPDATE Tableros SET deleted_at = NOW() WHERE id_tablero = :id");
$stmt->execute([':id' => $boardId]);

logAuditEvent($currentUser['user_id'], 'BOARD_ARCHIVED', 'Tableros', ['board_id' => $boardId]);
sendJsonResponse(200, "success", "Tablero archivado exitosamente mediante soft-delete.");
?>