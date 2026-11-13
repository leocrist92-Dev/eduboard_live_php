<?php
// backend/index.php
// Capa secundaria de protección (Defense in Depth) ante acceso directo a /backend/

declare(strict_types=1);

http_response_code(403);
header("Content-Type: application/json; charset=UTF-8");
header("X-Content-Type-Options: nosniff");
header("X-Frame-Options: DENY");

echo json_encode([
    "status"    => "error",
    "message"   => "Acceso denegado: La exploración directa del directorio backend está restringida.",
    "timestamp" => gmdate("Y-m-d\TH:i:s\Z")
], JSON_UNESCAPED_UNICODE);
exit();
