<?php
// backend/api/v1/workspaces/expel.php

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
$workspaceId = $input['workspace_id'] ?? null;
$targetUserId = $input['target_user_id'] ?? null;

if (!$workspaceId || !$targetUserId) {
    sendJsonResponse(400, "error", "Faltan parámetros obligatorios (workspace_id, target_user_id).");
}

$db = (new Database())->getConnection();

try {
    $db->beginTransaction();

    $stmtDelete = $db->prepare("DELETE FROM Participantes_Tablero WHERE id_usuario = :target_id AND id_tablero = :workspace_id");
    $stmtDelete->execute([':target_id' => $targetUserId, ':workspace_id' => $workspaceId]);

    logAuditEvent(
        $actor['user_id'], 
        'USER_EXPELLED', 
        'Participantes_Tablero', 
        ['target_user_id' => $targetUserId, 'workspace_id' => $workspaceId]
    );

    $db->commit();
    sendJsonResponse(200, "success", "Estudiante expulsado correctamente del espacio de trabajo.");
} catch (PDOException $e) {
    if ($db->inTransaction()) $db->rollBack();
    sendJsonResponse(500, "error", "Error interno al ejecutar expulsión: " . $e->getMessage());
}
?>