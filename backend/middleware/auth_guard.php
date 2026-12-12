<?php
declare(strict_types=1);

require_once __DIR__ . '/../helpers/response.php';

if (session_status() !== PHP_SESSION_ACTIVE) session_start();
if (!isset($_SESSION['user_id']) || !is_int($_SESSION['user_id'])) {
    jsonError('Authentication required.', 401);
}
