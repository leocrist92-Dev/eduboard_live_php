<?php
// backend/api/v1/admin/roles.php

declare(strict_types=1);

require_once '../../../config/cors.php';
require_once '../../../config/database.php';
require_once '../../../helpers/response.php';
require_once '../../../middleware/auth_middleware.php';
require_once '../../../middleware/rbac_middleware.php';

$currentUser = authenticateUser();
requireRole($currentUser, ['ADMIN', 'PROPIETARIO']);

$db = (new Database())->getConnection();
$stmt = $db->query("SELECT * FROM Roles_Sistema");
$roles = $stmt->fetchAll();

sendJsonResponse(200, "success", "Matriz de roles RBAC cargada.", $roles);
?>