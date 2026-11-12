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
    // 2. Consulta SQL con INNER JOIN para cruzar Usuarios, Participantes y Roles
    $query = "
        SELECT 
            u.id_usuario AS id, 
            u.nombre_completo AS name, 
            u.correo_electronico AS email, 
            u.estado_activo,
            r.nombre_rol AS role,
            pt.fecha_union
        FROM Participantes_Tablero pt
        INNER JOIN Usuarios u ON pt.id_usuario = u.id_usuario
        INNER JOIN Roles_Sistema r ON pt.id_rol = r.id_rol
        WHERE pt.id_tablero = :workspace_id
        ORDER BY pt.fecha_union ASC
    ";
    
    $stmt = $db->prepare($query);
    $stmt->execute([':workspace_id' => $workspaceId]);
    $members = $stmt->fetchAll();

    // 3. Validar si el tablero existe y tiene miembros
    if (!$members) {
        // Podría estar vacío o no existir, retornamos array vacío
        sendJsonResponse(200, "success", "No se encontraron miembros o el tablero está vacío.", []);
    }

    sendJsonResponse(200, "success", "Lista de miembros recuperada exitosamente.", $members);

} catch (PDOException $e) {
    sendJsonResponse(500, "error", "Error interno al consultar miembros: " . $e->getMessage());
}
?>