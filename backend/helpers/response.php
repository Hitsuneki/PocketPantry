<?php
declare(strict_types=1);

function jsonSuccess(array $payload = [], int $code = 200): never {
    http_response_code($code);
    echo json_encode(['success' => true, ...$payload], JSON_UNESCAPED_SLASHES);
    exit;
}

function jsonError(string $message, int $code = 400): never {
    http_response_code($code);
    echo json_encode(['success' => false, 'message' => $message], JSON_UNESCAPED_SLASHES);
    exit;
}
