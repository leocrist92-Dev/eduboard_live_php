<?php
// backend/helpers/response.php

declare(strict_types=1);

function sendJsonResponse(int $statusCode, string $status, string $message, mixed $data = null): void {
    http_response_code($statusCode);
    header("Content-Type: application/json; charset=UTF-8");
    
    $response = [
        "status" => $status,
        "message" => $message,
        "timestamp" => date("Y-m-d\TH:i:s\Z")
    ];

    if ($data !== null) {
        $response["data"] = $data;
    }

    echo json_encode($response, JSON_UNESCAPED_UNICODE);
    exit();
}
?>