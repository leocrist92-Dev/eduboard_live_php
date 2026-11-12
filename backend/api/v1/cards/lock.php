<?php
// backend/api/v1/cards/lock.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../helpers/audit_logger.php';
require_once '../../../middleware/auth_middleware.php';

if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
    sendJsonResponse(405, "error", "Método HTTP no permitido.");
}

$currentUser = authenticateUser();
$input = json_decode(file_get_contents("php://input"), true) ?? [];
$cardId = $input['card_id'] ?? '';
$isLocked = (bool)($input['is_locked'] ?? false);

$db = (new Database())->getConnection();
$stmt = $db->prepare(
    "UPDATE Elementos_Lienzo 
     SET propiedades_json = JSON_SET(propiedades_json, '$.is_locked', :is_locked) 
     WHERE id_elemento = :id"
);
$stmt->execute([':is_locked' => $isLocked ? 'true' : 'false', ':id' => $cardId]);

logAuditEvent($currentUser['user_id'], 'CARD_PIN_LOCK', 'Elementos_Lienzo', ['card_id' => $cardId, 'locked' => $isLocked]);

sendJsonResponse(200, "success", "Estado de fijado inmutable actualizado correctamente.");
?>