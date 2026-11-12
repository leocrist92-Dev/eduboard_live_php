<?php
// backend/api/v1/boards/index.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../middleware/auth_middleware.php';

$currentUser = authenticateUser();
$db = (new Database())->getConnection();

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $stmt = $db->prepare("SELECT * FROM Tableros WHERE deleted_at IS NULL ORDER BY fecha_creacion DESC");
    $stmt->execute();
    $boards = $stmt->fetchAll();
    sendJsonResponse(200, "success", "Tableros activos cargados exitosamente.", $boards);
}
?>