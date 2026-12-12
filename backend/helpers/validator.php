<?php
declare(strict_types=1);

function cleanString($value, int $max = 255): string {
    if (!is_string($value)) return '';
    return trim(filter_var($value, FILTER_SANITIZE_FULL_SPECIAL_CHARS, ['options' => ['max_range' => $max]]) ?: '');
}

function cleanInt($value, int $min = 0, int $max = 1000000): ?int {
    if (!is_int($value) && !(is_string($value) && preg_match('/^\d+$/', $value))) return null;
    $number = (int)$value;
    return $number >= $min && $number <= $max ? $number : null;
}

function isChairFacingTable(int $chairRow, int $chairCol, string $facing, int $tableRow, int $tableCol): bool {
    return match ($facing) {
        'N' => $tableRow === $chairRow - 1 && $tableCol === $chairCol,
        'S' => $tableRow === $chairRow + 1 && $tableCol === $chairCol,
        'E' => $tableRow === $chairRow && $tableCol === $chairCol + 1,
        'W' => $tableRow === $chairRow && $tableCol === $chairCol - 1,
        default => false,
    };
}
