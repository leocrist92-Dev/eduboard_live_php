<?php
// backend/api/v1/workspaces/join.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../helpers/validator.php';
require_once '../../../helpers/audit_logger.php';
require_once '../../../middleware/auth_middleware.php';

// 1. Validar que el método HTTP sea POST
if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(405, "error", "Método HTTP no permitido. Se requiere POST.");
}

// 2. Verificar autenticación mediante token Bearer JWT
$actor = authenticateUser();

// 3. Obtener y sanitizar el identificador del espacio de trabajo (UUID o código de invitación)
$input = json_decode(file_get_contents("php://input"), true) ?? [];
$rawCode = $input['workspace_id'] ?? $input['invite_code'] ?? '';
$workspaceId = Validator::sanitizeString((string)$rawCode);

if (empty($workspaceId)) {
    sendJsonResponse(400, "error", "El código UUID o identificador del espacio de trabajo es obligatorio.");
}

$db = (new Database())->getConnection();

try {
    // 1. Verificar que el Tablero exista
    $stmtBoard = $db->prepare(
        "SELECT id_tablero, titulo, id_propietario FROM Tableros WHERE id_tablero = :workspace_id LIMIT 1"
    );
    $stmtBoard->execute([':workspace_id' => $workspaceId]);
    $workspace = $stmtBoard->fetch();

    if (!$workspace) {
        sendJsonResponse(404, "error", "El tablero no existe o el código de invitación es inválido.");
    }

    // 2. Verificar si ya es propietario
    if ($workspace['id_propietario'] === $actor['user_id']) {
        sendJsonResponse(200, "success", "Ya eres el propietario de este tablero.", [
            "workspace"      => $workspace,
            "already_member" => true
        ]);
    }

    // 3. Verificar si ya está registrado en Participantes_Tablero
    $stmtCheck = $db->prepare(
        "SELECT id_rol FROM Participantes_Tablero WHERE id_usuario = :user_id AND id_tablero = :workspace_id LIMIT 1"
    );
    $stmtCheck->execute([
        ':user_id'      => $actor['user_id'],
        ':workspace_id' => $workspaceId
    ]);

    if ($stmtCheck->fetch()) {
        sendJsonResponse(200, "success", "Ya estás vinculado a este tablero.", [
            "workspace"      => $workspace,
            "already_member" => true
        ]);
    }

    // 4. Vincular al usuario como Colaborador (id_rol = 3)
    $db->beginTransaction();

    $defaultRoleId = 3;
    $stmtInsert = $db->prepare(
        "INSERT INTO Participantes_Tablero (id_usuario, id_tablero, id_rol) VALUES (:user_id, :workspace_id, :role_id)"
    );
    $stmtInsert->execute([
        ':user_id'      => $actor['user_id'],
        ':workspace_id' => $workspaceId,
        ':role_id'      => $defaultRoleId
    ]);

    logAuditEvent(
        $actor['user_id'],
        'WORKSPACE_JOINED',
        'Participantes_Tablero',
        [
            'workspace_id'     => $workspaceId,
            'workspace_title'  => $workspace['titulo'],
            'assigned_role_id' => $defaultRoleId
        ]
    );

    $db->commit();

    sendJsonResponse(201, "success", "Te has vinculado exitosamente al tablero.", [
        "workspace" => [
            "id_tablero" => $workspace['id_tablero'],
            "titulo"     => $workspace['titulo'],
            "id_rol"     => $defaultRoleId
        ],
        "already_member" => false
    ]);
} catch (PDOException $e) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    sendJsonResponse(500, "error", "Error interno al procesar la unión al espacio de trabajo: " . $e->getMessage());
}
?>