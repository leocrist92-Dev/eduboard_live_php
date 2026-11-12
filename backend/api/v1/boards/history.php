<?php
// backend/api/v1/boards/history.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../middleware/auth_middleware.php';

$currentUser = authenticateUser();
$boardId = $_GET['board_id'] ?? '';

$db = (new Database())->getConnection();
$stmt = $db->prepare("SELECT * FROM Auditoria_Historial WHERE entidad_afectada = 'Elementos_Lienzo' ORDER BY fecha_evento DESC LIMIT 50");
$stmt->execute();
$history = $stmt->fetchAll();

sendJsonResponse(200, "success", "Historial cronológico de la sesión cargado.", $history);
?>