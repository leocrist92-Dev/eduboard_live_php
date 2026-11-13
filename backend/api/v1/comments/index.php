<?php
// backend/api/v1/comments/index.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../helpers/audit_logger.php';
require_once '../../../middleware/auth_middleware.php';

$currentUser = authenticateUser();
$db = (new Database())->getConnection();

function generateMessageUuid(): string {
    return sprintf(
        '%04x%04x-%04x-%04x-%04x-%04x%04x%04x',
        mt_rand(0, 0xffff), mt_rand(0, 0xffff),
        mt_rand(0, 0xffff),
        mt_rand(0, 0x0fff) | 0x4000,
        mt_rand(0, 0x3fff) | 0x8000,
        mt_rand(0, 0xffff), mt_rand(0, 0xffff), mt_rand(0, 0xffff)
    );
}

function ensureBoardExists(PDO $db, string $boardId, string $ownerId): void {
    $stmtCheck = $db->prepare("SELECT id_tablero FROM Tableros WHERE id_tablero = :bid LIMIT 1");
    $stmtCheck->execute([':bid' => $boardId]);
    if (!$stmtCheck->fetch()) {
        $stmtCreate = $db->prepare(
            "INSERT INTO Tableros (id_tablero, titulo, id_propietario) VALUES (:bid, :titulo, :owner)"
        );
        $stmtCreate->execute([
            ':bid'    => $boardId,
            ':titulo' => 'Lienzo Colaborativo #' . $boardId,
            ':owner'  => $ownerId
        ]);
    }
}

// ----------------------------------------------------------------------------
// 1. OBTENER MENSAJES (GET):
//    - Si viene card_id: devuelve los comentarios del hilo de esa tarjeta.
//    - Si NO viene card_id: devuelve los mensajes del Chat General del tablero.
// ----------------------------------------------------------------------------
if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $boardId = trim($_GET['board_id'] ?? '');
    $cardId  = trim($_GET['card_id'] ?? '');

    if (empty($boardId)) {
        sendJsonResponse(400, "error", "El parámetro board_id es obligatorio.");
    }

    try {
        if (!empty($cardId)) {
            $prefix = "[CARD:" . $cardId . "] ";
            $stmt = $db->prepare("
                SELECT 
                    m.id_mensaje, 
                    m.id_usuario,
                    m.contenido_mensaje, 
                    m.fecha_envio, 
                    COALESCE(u.nombre_completo, 'Participante') AS autor 
                FROM Mensajes_Chat m
                LEFT JOIN Usuarios u ON m.id_usuario = u.id_usuario
                WHERE m.id_tablero = :board_id 
                  AND m.contenido_mensaje LIKE :prefix
                ORDER BY m.fecha_envio ASC
            ");
            $stmt->execute([
                ':board_id' => $boardId,
                ':prefix'   => $prefix . '%'
            ]);
            $rows = $stmt->fetchAll();

            $messages = array_map(function (array $row) use ($prefix): array {
                if (strpos($row['contenido_mensaje'], $prefix) === 0) {
                    $row['contenido_mensaje'] = substr($row['contenido_mensaje'], strlen($prefix));
                }
                return $row;
            }, $rows);

            sendJsonResponse(200, "success", "Comentarios de la tarjeta cargados.", $messages);
        } else {
            // Chat General de la sala (excluye comentarios internos de tarjetas)
            $stmt = $db->prepare("
                SELECT 
                    m.id_mensaje, 
                    m.id_usuario,
                    m.contenido_mensaje, 
                    m.fecha_envio, 
                    COALESCE(u.nombre_completo, 'Participante') AS autor 
                FROM Mensajes_Chat m
                LEFT JOIN Usuarios u ON m.id_usuario = u.id_usuario
                WHERE m.id_tablero = :board_id 
                  AND m.contenido_mensaje NOT LIKE '[CARD:%'
                ORDER BY m.fecha_envio ASC
            ");
            $stmt->execute([':board_id' => $boardId]);
            $chatMessages = $stmt->fetchAll();

            sendJsonResponse(200, "success", "Mensajes del chat general cargados.", $chatMessages);
        }
    } catch (PDOException $e) {
        sendJsonResponse(500, "error", "Error SQL al leer mensajes: " . $e->getMessage());
    }
}

// ----------------------------------------------------------------------------
// 2. GUARDAR NUEVO MENSAJE (POST):
//    - Si viene card_id: guarda comentario en el debate de esa tarjeta.
//    - Si NO viene card_id: guarda mensaje en el Chat General del tablero.
// ----------------------------------------------------------------------------
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $input   = json_decode(file_get_contents("php://input"), true) ?? [];
    $boardId = trim($input['board_id'] ?? '');
    $cardId  = trim($input['card_id'] ?? '');
    $content = trim($input['content'] ?? '');

    if (empty($boardId) || empty($content)) {
        sendJsonResponse(400, "error", "Los campos board_id y content son obligatorios.");
    }

    try {
        ensureBoardExists($db, $boardId, $currentUser['user_id']);

        $msgId = generateMessageUuid();
        $isCardComment = !empty($cardId);
        $storedContent = $isCardComment ? "[CARD:" . $cardId . "] " . $content : $content;

        $stmt = $db->prepare(
            "INSERT INTO Mensajes_Chat (id_mensaje, id_tablero, id_usuario, contenido_mensaje) 
             VALUES (:id, :board, :user, :content)"
        );
        $stmt->execute([
            ':id'      => $msgId,
            ':board'   => $boardId,
            ':user'    => $currentUser['user_id'],
            ':content' => $storedContent
        ]);

        logAuditEvent(
            $currentUser['user_id'],
            $isCardComment ? 'CARD_COMMENT_ADDED' : 'BOARD_CHAT_MESSAGE',
            'Mensajes_Chat',
            [
                'message_id' => $msgId,
                'board_id'   => $boardId,
                'card_id'    => $isCardComment ? $cardId : null
            ]
        );

        sendJsonResponse(201, "success", $isCardComment ? "Comentario guardado." : "Mensaje enviado al chat.", [
            'id_mensaje'        => $msgId,
            'id_usuario'        => $currentUser['user_id'],
            'contenido_mensaje' => $content,
            'fecha_envio'       => date('Y-m-d H:i:s')
        ]);
    } catch (PDOException $e) {
        sendJsonResponse(500, "error", "Error SQL al guardar mensaje: " . $e->getMessage());
    }
}

sendJsonResponse(405, "error", "Método HTTP no permitido.");
?>