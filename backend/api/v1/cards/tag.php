<?php
// backend/api/v1/cards/tag.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../middleware/auth_middleware.php';

if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
    sendJsonResponse(405, "error", "Método HTTP no permitido.");
}

$currentUser = authenticateUser();
$input = json_decode(file_get_contents("php://input"), true) ?? [];
$cardId = $input['card_id'] ?? '';
$tag = $input['tag'] ?? 'Cátedra';
$color = $input['color'] ?? 'bg-amber-50 border-amber-200';

$db = (new Database())->getConnection();
$stmt = $db->prepare(
    "UPDATE Elementos_Lienzo 
     SET propiedades_json = JSON_SET(propiedades_json, '$.tag', :tag, '$.color', :color) 
     WHERE id_elemento = :id"
);
$stmt->execute([':tag' => $tag, ':color' => $color, ':id' => $cardId]);

sendJsonResponse(200, "success", "Etiqueta semántica de color actualizada.");
?>