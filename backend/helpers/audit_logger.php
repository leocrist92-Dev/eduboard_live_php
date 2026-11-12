<?php
// backend/helpers/audit_logger.php

declare(strict_types=1);

require_once __DIR__ . '/../config/database.php';

function logAuditEvent(?string $userId, string $action, string $affectedEntity, ?array $detailsJson): void {
    try {
        $db = (new Database())->getConnection();
        $ip = $_SERVER['REMOTE_ADDR'] ?? '127.0.0.1';

        $query = "INSERT INTO Auditoria_Historial (id_usuario, accion, entidad_afectada, detalle_json, ip_origen) 
                  VALUES (:user_id, :action, :entity, :details, :ip)";
        
        $stmt = $db->prepare($query);
        $stmt->bindValue(':user_id', $userId);
        $stmt->bindValue(':action', $action);
        $stmt->bindValue(':entity', $affectedEntity);
        $stmt->bindValue(':details', $detailsJson ? json_encode($detailsJson, JSON_UNESCAPED_UNICODE) : null);
        $stmt->bindValue(':ip', $ip);
        
        $stmt->execute();
    } catch (Exception $e) {
        error_log("Falla en Audit Logger WORM: " . $e->getMessage());
    }
}
?>