<?php
// backend/api/v1/comments/index.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../middleware/auth_middleware.php';

$currentUser = authenticateUser();
$db = (new Database())->getConnection();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $boardId = $_GET['board_id'] ?? '';
    $stmt = $db->prepare("SELECT * FROM Mensajes_Chat WHERE id_tablero = :board_id ORDER BY fecha_envio ASC");
    $stmt->execute([':board_id' => $boardId]);
    $comments = $stmt->fetchAll();
    sendJsonResponse(200, "success", "Comentarios del hilo recuperados.", $comments);
}
?>