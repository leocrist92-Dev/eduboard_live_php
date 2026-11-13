<?php
// backend/api/v1/workspaces/members.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../middleware/auth_middleware.php';

// 1. Autenticación obligatoria
$currentUser = authenticateUser();

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendJsonResponse(405, "error", "Método HTTP no permitido. Se requiere GET.");
}

$workspaceId = $_GET['workspace_id'] ?? '';

if (empty($workspaceId)) {
    sendJsonResponse(400, "error", "El parámetro workspace_id es obligatorio.");
}

$db = (new Database())->getConnection();

try {
    // 1. Verificar datos del tablero y su propietario
    $stmtBoard = $db->prepare("SELECT id_tablero, titulo, id_propietario FROM Tableros WHERE id_tablero = :wid LIMIT 1");
    $stmtBoard->execute([':wid' => $workspaceId]);
    $board = $stmtBoard->fetch();

    if (!$board) {
        sendJsonResponse(404, "error", "El tablero solicitado no existe.");
    }

    // 2. Consultar integrantes registrados en Participantes_Tablero
    $query = "
        SELECT 
            u.id_usuario AS id, 
            u.nombre_completo AS name, 
            u.correo_electronico AS email, 
            u.estado_activo,
            pt.id_rol,
            r.nombre_rol AS role,
            -- pt.fecha_union
            pt.fecha_invitacion
        FROM Participantes_Tablero pt
        INNER JOIN Usuarios u ON pt.id_usuario = u.id_usuario
        INNER JOIN Roles_Sistema r ON pt.id_rol = r.id_rol
        WHERE pt.id_tablero = :workspace_id
        -- ORDER BY pt.id_rol ASC, pt.fecha_union ASC
        ORDER BY pt.id_rol ASC, pt.fecha_invitacion ASC
    ";

    $stmt = $db->prepare($query);
    $stmt->execute([':workspace_id' => $workspaceId]);
    $members = $stmt->fetchAll();

    // 3. Garantizar que el propietario del tablero siempre aparezca en la lista
    $ownerId = $board['id_propietario'] ?? '';
    if (!empty($ownerId)) {
        $ownerInList = false;
        foreach ($members as $m) {
            if ($m['id'] === $ownerId) {
                $ownerInList = true;
                break;
            }
        }

        if (!$ownerInList) {
            $stmtOwner = $db->prepare(
                "SELECT id_usuario AS id, nombre_completo AS name, correo_electronico AS email, estado_activo, fecha_registro AS fecha_union
                 FROM Usuarios WHERE id_usuario = :oid LIMIT 1"
            );
            $stmtOwner->execute([':oid' => $ownerId]);
            $ownerRow = $stmtOwner->fetch();

            if ($ownerRow) {
                $ownerRow['id_rol'] = 1;
                $ownerRow['role'] = 'Propietario';
                array_unshift($members, $ownerRow);
            }
        }
    }

    sendJsonResponse(200, "success", "Lista de participantes recuperada exitosamente.", $members);

} catch (PDOException $e) {
    sendJsonResponse(500, "error", "Error interno al consultar miembros: " . $e->getMessage());
}
?>