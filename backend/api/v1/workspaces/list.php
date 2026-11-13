<?php
// backend/api/v1/workspaces/list.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../middleware/auth_middleware.php';

// 1. Validar autenticación JWT
$currentUser = authenticateUser();

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    sendJsonResponse(405, "error", "Método HTTP no permitido. Se requiere GET.");
}

$db = (new Database())->getConnection();

try {
    // 2. Consultar los espacios/tableros donde el usuario es propietario o participante activo
    $query = "
        SELECT DISTINCT 
            t.id_tablero, 
            t.titulo, 
            t.fecha_creacion, 
            t.id_propietario
        FROM Tableros t
        LEFT JOIN Participantes_Tablero pt ON t.id_tablero = pt.id_tablero
        WHERE (t.id_propietario = :uid1 OR pt.id_usuario = :uid2)
        ORDER BY t.fecha_creacion DESC
    ";
    
    $stmt = $db->prepare($query);
    $stmt->execute([
        ':uid1' => $currentUser['user_id'],
        ':uid2' => $currentUser['user_id']
    ]);
    $workspaces = $stmt->fetchAll();

    sendJsonResponse(200, "success", "Workspaces cargados exitosamente.", $workspaces);

} catch (PDOException $e) {
    sendJsonResponse(500, "error", "Error SQL al listar workspaces: " . $e->getMessage());
}
?>