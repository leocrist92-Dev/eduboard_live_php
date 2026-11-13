<?php
// backend/api/v1/cards/manage.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../helpers/audit_logger.php';
require_once '../../../middleware/auth_middleware.php';

// 1. Validar token JWT del usuario autenticado
$currentUser = authenticateUser();
$db = (new Database())->getConnection();

/**
 * Genera un UUID v4 compatible con CHAR(36) en MySQL
 */
function generateUuidV4(): string {
    return sprintf(
        '%04x%04x-%04x-%04x-%04x-%04x%04x%04x',
        mt_rand(0, 0xffff), mt_rand(0, 0xffff),
        mt_rand(0, 0xffff),
        mt_rand(0, 0x0fff) | 0x4000,
        mt_rand(0, 0x3fff) | 0x8000,
        mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff)
    );
}

// ----------------------------------------------------------------------------
// LECTURA DE TARJETAS DEL LIENZO (GET)
// ----------------------------------------------------------------------------
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $boardId = trim($_GET['board_id'] ?? '');

    if (empty($boardId)) {
        sendJsonResponse(400, "error", "El parámetro board_id es obligatorio.");
    }

    try {
        $stmt = $db->prepare("
            SELECT 
                e.id_elemento,
                e.id_tablero,
                e.id_creador,
                e.tipo_elemento,
                e.propiedades_json,
                u.nombre_completo AS autor_nombre
            FROM Elementos_Lienzo e
            LEFT JOIN Usuarios u ON e.id_creador = u.id_usuario
            WHERE e.id_tablero = :board_id
        ");
        $stmt->execute([':board_id' => $boardId]);
        $rows = $stmt->fetchAll();

        // Decodificar propiedades_json para entregar un objeto limpio al Frontend
        $cards = array_map(function (array $row): array {
            $props = [];
            if (!empty($row['propiedades_json'])) {
                $decoded = json_decode($row['propiedades_json'], true);
                if (is_array($decoded)) {
                    $props = $decoded;
                }
            }

            return [
                'id_elemento'     => $row['id_elemento'],
                'id_tablero'      => $row['id_tablero'],
                'id_creador'      => $row['id_creador'],
                'tipo_elemento'   => $row['tipo_elemento'],
                'titulo'          => $props['title'] ?? 'Nota',
                'contenido_texto' => $props['content'] ?? '',
                'contenido_latex' => $props['latex'] ?? null,
                'autor_nombre'    => $row['autor_nombre'] ?? ($props['author'] ?? 'Usuario'),
                'propiedades_json'=> $props
            ];
        }, $rows);

        sendJsonResponse(200, "success", "Tarjetas obtenidas exitosamente.", $cards);
    } catch (PDOException $e) {
        sendJsonResponse(500, "error", "Error SQL al obtener tarjetas: " . $e->getMessage());
    }
}

// Leer cuerpo JSON para POST, PUT y DELETE
$input = json_decode(file_get_contents("php://input"), true) ?? [];

// ----------------------------------------------------------------------------
// CREACIÓN DE NUEVA TARJETA (POST)
// ----------------------------------------------------------------------------
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $boardId = trim($input['board_id'] ?? '');
    $title   = trim($input['title'] ?? 'Nota');
    $content = trim($input['content'] ?? '');

    if (empty($boardId) || empty($title)) {
        sendJsonResponse(400, "error", "El identificador del tablero y el título son obligatorios.");
    }

    try {
        // Verificar que el tablero exista en la tabla Tableros (evita error de Foreign Key)
        $stmtCheckBoard = $db->prepare("SELECT id_tablero FROM Tableros WHERE id_tablero = :board_id LIMIT 1");
        $stmtCheckBoard->execute([':board_id' => $boardId]);

        if (!$stmtCheckBoard->fetch()) {
            // Si es el tablero de acceso rápido 'b-74e', crearlo automáticamente para evitar fallo FK
            if ($boardId === 'b-74e') {
                $stmtCreateDefault = $db->prepare(
                    "INSERT INTO Tableros (id_tablero, titulo, id_propietario) VALUES (:id, :titulo, :owner)"
                );
                $stmtCreateDefault->execute([
                    ':id'     => 'b-74e',
                    ':titulo' => 'Lienzo Colaborativo General',
                    ':owner'  => $currentUser['user_id']
                ]);
            } else {
                sendJsonResponse(404, "error", "El tablero seleccionado no existe en la base de datos.");
            }
        }

        $cardId = generateUuidV4();

        // Empaquetar todos los atributos visuales y textuales en propiedades_json
        $propiedades = [
            'title'     => $title,
            'content'   => $content,
            'latex'     => $input['latex'] ?? null,
            'author'    => $input['author'] ?? 'Usuario',
            'tag'       => $input['tag'] ?? 'Aporte',
            'x'         => (int)($input['x'] ?? 120),
            'y'         => (int)($input['y'] ?? 120),
            'color'     => $input['color'] ?? 'bg-emerald-50 border-emerald-200 text-emerald-950',
            'is_locked' => false
        ];

        $stmt = $db->prepare("
            INSERT INTO Elementos_Lienzo (id_elemento, id_tablero, id_creador, tipo_elemento, propiedades_json)
            VALUES (:id, :board, :creator, :tipo, :props)
        ");
        $stmt->execute([
            ':id'      => $cardId,
            ':board'   => $boardId,
            ':creator' => $currentUser['user_id'],
            ':tipo'    => 'sticky_note',
            ':props'   => json_encode($propiedades, JSON_UNESCAPED_UNICODE)
        ]);

        logAuditEvent($currentUser['user_id'], 'CARD_CREATED', 'Elementos_Lienzo', [
            'card_id'  => $cardId,
            'board_id' => $boardId,
            'title'    => $title
        ]);

        sendJsonResponse(201, "success", "Tarjeta creada y guardada en MySQL.", [
            "id_elemento"      => $cardId,
            "propiedades_json" => $propiedades
        ]);
    } catch (PDOException $e) {
        sendJsonResponse(500, "error", "Error SQL al crear tarjeta: " . $e->getMessage());
    }
}

// ----------------------------------------------------------------------------
// ACTUALIZACIÓN DE CONTENIDO DE TARJETA (PUT)
// ----------------------------------------------------------------------------
if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    $input   = json_decode(file_get_contents("php://input"), true) ?? [];
    $cardId  = trim($input['card_id'] ?? '');
    $title   = trim($input['title'] ?? '');
    $content = trim($input['content'] ?? '');

    if (empty($cardId) || empty($title)) {
        sendJsonResponse(400, "error", "Los campos card_id y title son obligatorios para editar.");
    }

    try {
        $stmtCheck = $db->prepare("SELECT propiedades_json FROM Elementos_Lienzo WHERE id_elemento = :id LIMIT 1");
        $stmtCheck->execute([':id' => $cardId]);
        $existing = $stmtCheck->fetch();

        if (!$existing) {
            sendJsonResponse(404, "error", "La tarjeta solicitada no existe.");
        }

        $props = json_decode($existing['propiedades_json'] ?? '{}', true);
        if (!is_array($props)) {
            $props = [];
        }

        if (!empty($props['is_locked'])) {
            sendJsonResponse(403, "error", "Esta tarjeta está fijada por el docente y no puede editarse.");
        }

        $props['title'] = $title;
        $props['content'] = $content;

        $stmtUpdate = $db->prepare(
            "UPDATE Elementos_Lienzo SET propiedades_json = :props WHERE id_elemento = :id"
        );
        $stmtUpdate->execute([
            ':props' => json_encode($props, JSON_UNESCAPED_UNICODE),
            ':id'    => $cardId
        ]);

        logAuditEvent($currentUser['user_id'], 'CARD_UPDATED', 'Elementos_Lienzo', [
            'card_id' => $cardId,
            'title'   => $title
        ]);

        sendJsonResponse(200, "success", "Tarjeta actualizada correctamente.", [
            'id_elemento' => $cardId,
            'title'       => $title,
            'content'     => $content
        ]);
    } catch (PDOException $e) {
        sendJsonResponse(500, "error", "Error SQL al actualizar la tarjeta: " . $e->getMessage());
    }
}

// ----------------------------------------------------------------------------
// ELIMINACIÓN DE TARJETA (DELETE)
// ----------------------------------------------------------------------------
if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    $cardId = trim($input['card_id'] ?? '');

    if (empty($cardId)) {
        sendJsonResponse(400, "error", "El identificador de la tarjeta (card_id) es obligatorio.");
    }

    try {
        $stmt = $db->prepare("DELETE FROM Elementos_Lienzo WHERE id_elemento = :id");
        $stmt->execute([':id' => $cardId]);

        logAuditEvent($currentUser['user_id'], 'CARD_DELETED', 'Elementos_Lienzo', ['card_id' => $cardId]);

        sendJsonResponse(200, "success", "Tarjeta eliminada de MySQL.");
    } catch (PDOException $e) {
        sendJsonResponse(500, "error", "Error SQL al eliminar tarjeta: " . $e->getMessage());
    }
}

sendJsonResponse(405, "error", "Método HTTP no soportado.");
?>