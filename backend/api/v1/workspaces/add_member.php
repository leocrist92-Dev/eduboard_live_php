<?php
// backend/api/v1/workspaces/add_member.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../helpers/audit_logger.php';
require_once '../../../middleware/auth_middleware.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    sendJsonResponse(405, "error", "Método HTTP no permitido. Se requiere POST.");
}

// 1. Validar autenticación JWT del usuario que realiza la vinculación
$actor = authenticateUser();

$input        = json_decode(file_get_contents("php://input"), true) ?? [];
$workspaceId  = trim((string)($input['workspace_id'] ?? ''));
$targetUserId = trim((string)($input['target_user_id'] ?? ''));
$roleId       = (int)($input['role_id'] ?? 3); // 2: Docente/Editor, 3: Estudiante/Colaborador

if (empty($workspaceId) || empty($targetUserId)) {
    sendJsonResponse(400, "error", "Los parámetros workspace_id y target_user_id son obligatorios.");
}

if (!in_array($roleId, [1, 2, 3], true)) {
    $roleId = 3;
}

$db = (new Database())->getConnection();

try {
    // 2. Verificar que el tablero exista
    $stmtBoard = $db->prepare("SELECT id_tablero, titulo, id_propietario FROM Tableros WHERE id_tablero = :wid LIMIT 1");
    $stmtBoard->execute([':wid' => $workspaceId]);
    $board = $stmtBoard->fetch();

    if (!$board) {
        sendJsonResponse(404, "error", "El tablero o espacio de trabajo indicado no existe.");
    }

    // 3. Verificar que el usuario actual sea propietario o tenga rol Editor/Docente (id_rol <= 2)
    $isOwner = ($board['id_propietario'] === $actor['user_id']);
    if (!$isOwner) {
        $stmtActorRole = $db->prepare(
            "SELECT id_rol FROM Participantes_Tablero WHERE id_usuario = :uid AND id_tablero = :wid LIMIT 1"
        );
        $stmtActorRole->execute([
            ':uid' => $actor['user_id'],
            ':wid' => $workspaceId
        ]);
        $actorParticipant = $stmtActorRole->fetch();

        if (!$actorParticipant || (int)$actorParticipant['id_rol'] > 2) {
            sendJsonResponse(403, "error", "No tienes permisos suficientes para vincular participantes a este tablero.");
        }
    }

    // 4. Verificar que el estudiante o profesor destino exista y esté activo
    $stmtTarget = $db->prepare(
        "SELECT id_usuario, nombre_completo, correo_electronico FROM Usuarios WHERE id_usuario = :tuid AND estado_activo = TRUE LIMIT 1"
    );
    $stmtTarget->execute([':tuid' => $targetUserId]);
    $targetUser = $stmtTarget->fetch();

    if (!$targetUser) {
        sendJsonResponse(404, "error", "El usuario seleccionado no existe o se encuentra inactivo.");
    }

    $db->beginTransaction();

    // 5. Asegurar que el propietario también figure en Participantes_Tablero si aún no estaba
    if (!empty($board['id_propietario'])) {
        $stmtCheckOwner = $db->prepare(
            "SELECT id_usuario FROM Participantes_Tablero WHERE id_usuario = :oid AND id_tablero = :wid LIMIT 1"
        );
        $stmtCheckOwner->execute([
            ':oid' => $board['id_propietario'],
            ':wid' => $workspaceId
        ]);
        if (!$stmtCheckOwner->fetch()) {
            $stmtInsertOwner = $db->prepare(
                "INSERT INTO Participantes_Tablero (id_usuario, id_tablero, id_rol) VALUES (:oid, :wid, 1)"
            );
            $stmtInsertOwner->execute([
                ':oid' => $board['id_propietario'],
                ':wid' => $workspaceId
            ]);
        }
    }

    // 6. Verificar si el participante ya está vinculado al tablero
    $stmtExists = $db->prepare(
        "SELECT id_rol FROM Participantes_Tablero WHERE id_usuario = :tuid AND id_tablero = :wid LIMIT 1"
    );
    $stmtExists->execute([
        ':tuid' => $targetUserId,
        ':wid'  => $workspaceId
    ]);
    $existingMember = $stmtExists->fetch();

    if ($existingMember) {
        $stmtUpdate = $db->prepare(
            "UPDATE Participantes_Tablero SET id_rol = :rid WHERE id_usuario = :tuid AND id_tablero = :wid"
        );
        $stmtUpdate->execute([
            ':rid'  => $roleId,
            ':tuid' => $targetUserId,
            ':wid'  => $workspaceId
        ]);
        $actionMessage = "Rol del participante actualizado correctamente.";
    } else {
        $stmtInsert = $db->prepare(
            "INSERT INTO Participantes_Tablero (id_usuario, id_tablero, id_rol) VALUES (:tuid, :wid, :rid)"
        );
        $stmtInsert->execute([
            ':tuid' => $targetUserId,
            ':wid'  => $workspaceId,
            ':rid'  => $roleId
        ]);
        $actionMessage = "Participante vinculado al tablero exitosamente.";
    }

    // Obtener nombre del rol asignado
    $stmtRoleName = $db->prepare("SELECT nombre_rol FROM Roles_Sistema WHERE id_rol = :rid LIMIT 1");
    $stmtRoleName->execute([':rid' => $roleId]);
    $roleRow = $stmtRoleName->fetch();
    $roleName = $roleRow['nombre_rol'] ?? ($roleId === 2 ? 'Editor' : 'Visualizador');

    // 7. Registrar evento inmutable en Auditoría WORM (HU-017)
    logAuditEvent(
        $actor['user_id'],
        'MEMBER_LINKED',
        'Participantes_Tablero',
        [
            'workspace_id'      => $workspaceId,
            'workspace_title'   => $board['titulo'],
            'linked_user_id'    => $targetUser['id_usuario'],
            'linked_user_email' => $targetUser['correo_electronico'],
            'assigned_role_id'  => $roleId,
            'assigned_role'     => $roleName
        ]
    );

    $db->commit();

    sendJsonResponse(201, "success", $actionMessage, [
        'id'          => $targetUser['id_usuario'],
        'name'        => $targetUser['nombre_completo'],
        'email'       => $targetUser['correo_electronico'],
        'id_rol'      => $roleId,
        'role'        => $roleName,
        'fecha_union' => date('Y-m-d H:i:s')
    ]);
} catch (PDOException $e) {
    if ($db->inTransaction()) {
        $db->rollBack();
    }
    sendJsonResponse(500, "error", "Error SQL al vincular participante: " . $e->getMessage());
}
?>