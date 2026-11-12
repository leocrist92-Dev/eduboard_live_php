<?php
// backend/api/v1/audit/logs.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../middleware/auth_middleware.php';

$currentUser = authenticateUser();

$db = (new Database())->getConnection();
$stmt = $db->query("SELECT * FROM Auditoria_Historial ORDER BY fecha_evento DESC LIMIT 100");
$logs = $stmt->fetchAll();

sendJsonResponse(200, "success", "Bitácora de auditoría forense WORM cargada.", $logs);
?>