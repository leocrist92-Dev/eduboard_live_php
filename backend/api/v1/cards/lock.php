<?php
// backend/api/v1/cards/lock.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../helpers/audit_logger.php';
require_once '../../../middleware/auth_middleware.php';

if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
    sendJsonResponse(405, "error", "Método HTTP no permitido. Se requiere PUT.");
}

$currentUser = authenticateUser();
$input    = json_decode(file_get_contents("php://input"), true) ?? [];
$cardId   = trim($input['card_id'] ?? '');
$isLocked = (bool)($input['is_locked'] ?? false);

if (empty($cardId)) {
    sendJsonResponse(400, "error", "El identificador card_id es obligatorio.");
}

$db = (new Database())->getConnection();

try {
    $stmtSelect = $db->prepare("SELECT propiedades_json FROM Elementos_Lienzo WHERE id_elemento = :id LIMIT 1");
    $stmtSelect->execute([':id' => $cardId]);
    $row = $stmtSelect->fetch();

    if (!$row) {
        sendJsonResponse(404, "error", "Tarjeta no encontrada.");
    }

    $props = json_decode($row['propiedades_json'] ?? '{}', true);
    if (!is_array($props)) {
        $props = [];
    }

    $props['is_locked'] = $isLocked;

    $stmtUpdate = $db->prepare("UPDATE Elementos_Lienzo SET propiedades_json = :props WHERE id_elemento = :id");
    $stmtUpdate->execute([
        ':props' => json_encode($props, JSON_UNESCAPED_UNICODE),
        ':id'    => $cardId
    ]);

    logAuditEvent($currentUser['user_id'], $isLocked ? 'CARD_PINNED' : 'CARD_UNPINNED', 'Elementos_Lienzo', [
        'card_id'   => $cardId,
        'is_locked' => $isLocked
    ]);

    sendJsonResponse(200, "success", $isLocked ? "Tarjeta fijada." : "Tarjeta desfijada y lista para mover.", [
        'card_id'   => $cardId,
        'is_locked' => $isLocked
    ]);
} catch (PDOException $e) {
    sendJsonResponse(500, "error", "Error SQL al cambiar estado de fijado: " . $e->getMessage());
}
?>