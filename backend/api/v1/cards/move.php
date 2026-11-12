<?php
// backend/api/v1/cards/move.php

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
$x = $input['x'] ?? 0;
$y = $input['y'] ?? 0;

$db = (new Database())->getConnection();
$stmt = $db->prepare(
    "UPDATE Elementos_Lienzo 
     SET propiedades_json = JSON_SET(propiedades_json, '$.x', :x, '$.y', :y) 
     WHERE id_elemento = :id"
);
$stmt->execute([':x' => $x, ':y' => $y, ':id' => $cardId]);

sendJsonResponse(200, "success", "Coordenadas del lienzo sincronizadas correctamente.");
?>