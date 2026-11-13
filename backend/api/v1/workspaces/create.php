<?php
// backend/api/v1/workspaces/create.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../helpers/audit_logger.php';
require_once '../../../middleware/auth_middleware.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(405, "error", "Método HTTP no permitido.");
}

$actor = authenticateUser();
$input = json_decode(file_get_contents("php://input"), true) ?? [];
$title = trim($input['title'] ?? '');
$code = trim($input['code'] ?? 'GENERAL');

if (empty($title)) {
    sendJsonResponse(400, "error", "El título del espacio de trabajo es obligatorio.");
}

$db = (new Database())->getConnection();

try {
    $workspaceId = sprintf('ws-%04x-%04x', mt_rand(0, 0xffff), mt_rand(0, 0xffff));

    $stmt = $db->prepare("INSERT INTO Tableros (id_tablero, titulo, id_propietario) VALUES (:id, :title, :owner)");
    $stmt->execute([':id' => $workspaceId, ':title' => $title, ':owner' => $actor['user_id']]);

    // Registrar al creador como Propietario (id_rol = 1) en Participantes_Tablero
    $stmtPart = $db->prepare(
        "INSERT INTO Participantes_Tablero (id_usuario, id_tablero, id_rol) VALUES (:uid, :wid, 1)"
    );
    $stmtPart->execute([
        ':uid' => $actor['user_id'],
        ':wid' => $workspaceId
    ]);

    logAuditEvent($actor['user_id'], 'WORKSPACE_CREATED', 'Tableros', ['workspace_id' => $workspaceId, 'title' => $title]);

    sendJsonResponse(201, "success", "Workspace creado exitosamente.", ["workspace_id" => $workspaceId]);
} catch (PDOException $e) {
    sendJsonResponse(500, "error", "Error SQL al crear el workspace: " . $e->getMessage());
}
?>