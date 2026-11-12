<?php
// backend/api/v1/cards/manage.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../helpers/audit_logger.php';
require_once '../../../middleware/auth_middleware.php';

$currentUser = authenticateUser();
$db = (new Database())->getConnection();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $boardId = $_GET['board_id'] ?? '';
    $stmt = $db->prepare("SELECT * FROM Elementos_Lienzo WHERE id_tablero = :board_id");
    $stmt->execute([':board_id' => $boardId]);
    $cards = $stmt->fetchAll();
    sendJsonResponse(200, "success", "Tarjetas del lienzo obtenidas.", $cards);
}
?>