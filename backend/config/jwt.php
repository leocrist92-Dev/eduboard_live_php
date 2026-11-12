<?php
// backend/config/jwt.php

declare(strict_types=1);

define('JWT_SECRET', 'eduboard_super_secret_jwt_key_2026_cscl');
define('JWT_ISSUER', 'eduboard_live_api');
define('JWT_TTL', 86400); // Vigencia de 24 horas (en segundos)
?>