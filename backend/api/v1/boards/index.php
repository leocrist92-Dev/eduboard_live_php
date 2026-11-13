<?php
// backend/api/v1/boards/index.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../helpers/audit_logger.php';
require_once '../../../middleware/auth_middleware.php';

// 1. Validar autenticación JWT
$currentUser = authenticateUser();
$db = (new Database())->getConnection();

// ----------------------------------------------------------------------------
// OBTENER TABLEROS (GET)
// ----------------------------------------------------------------------------
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    try {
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
        $boards = $stmt->fetchAll();

        sendJsonResponse(200, "success", "Tableros cargados exitosamente.", $boards);
    } catch (PDOException $e) {
        sendJsonResponse(500, "error", "Error SQL al obtener tableros: " . $e->getMessage());
    }
}

// ----------------------------------------------------------------------------
// CREAR NUEVO TABLERO (POST)
// ----------------------------------------------------------------------------
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents("php://input"), true) ?? [];
    $title = trim($input['titulo'] ?? $input['title'] ?? '');

    if (empty($title)) {
        sendJsonResponse(400, "error", "El título del tablero es obligatorio.");
    }

    try {
        $db->beginTransaction();

        // Generar UUID v4 compatible con CHAR(36)
        $boardId = sprintf('%04x%04x-%04x-%04x-%04x-%04x%04x%04x',
            mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff),
            mt_rand(0, 0x0fff) | 0x4000, mt_rand(0, 0x3fff) | 0x8000,
            mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff)
        );

        // Insertar en tabla Tableros (usando solo columnas base garantizadas)
        $stmt = $db->prepare(
            "INSERT INTO Tableros (id_tablero, titulo, id_propietario) 
             VALUES (:id, :titulo, :propietario)"
        );
        $stmt->execute([
            ':id' => $boardId,
            ':titulo' => $title,
            ':propietario' => $currentUser['user_id']
        ]);

        // Registrar al creador como Propietario (id_rol = 1) en Participantes_Tablero
        $stmtPart = $db->prepare(
            "INSERT INTO Participantes_Tablero (id_usuario, id_tablero, id_rol) 
             VALUES (:uid, :tid, 1)"
        );
        $stmtPart->execute([
            ':uid' => $currentUser['user_id'],
            ':tid' => $boardId
        ]);

        logAuditEvent($currentUser['user_id'], 'BOARD_CREATED', 'Tableros', ['board_id' => $boardId, 'titulo' => $title]);

        $db->commit();

        sendJsonResponse(201, "success", "Tablero creado exitosamente en MySQL.", [
            "id_tablero" => $boardId,
            "titulo" => $title
        ]);
    } catch (PDOException $e) {
        if ($db->inTransaction()) {
            $db->rollBack();
        }
        sendJsonResponse(500, "error", "Error SQL al crear tablero: " . $e->getMessage());
    }
}

sendJsonResponse(405, "error", "Método HTTP no permitido.");
?>