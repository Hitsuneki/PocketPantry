<?php
declare(strict_types=1);

$themeIds = [
    'cozy_cartoon',
    'fantasy',
    'celestial',
    'oriental',
    'pastel',
    'japanese',
    'medieval',
    'whimsical',
];

$floorSwatches = [
    'honey_oak',
    'cream_checker',
    'moss_flagstone',
    'terracotta_tile',
    'amethyst_mosaic',
];
$floorVariants = ['plank', 'checker', 'stone', 'mosaic'];
foreach (array_slice($themeIds, 1) as $themeId) {
    foreach ($floorVariants as $variant) {
        $floorSwatches[] = "{$themeId}_{$variant}";
    }
}

$wallSwatches = [
    'parchment_wainscot',
    'sage_cottage',
    'berry_blossom',
    'twilight_stucco',
];
$wallVariants = ['full_wall', 'window', 'door', 'pillar'];
foreach (array_slice($themeIds, 1) as $themeId) {
    foreach ($wallVariants as $variant) {
        $wallSwatches[] = "{$themeId}_{$variant}";
    }
}

$themePlaceables = [];
foreach ($themeIds as $themeId) {
    foreach (['table', 'chair'] as $objectType) {
        $themePlaceables[] = [
            'id' => "{$objectType}_{$themeId}",
            'base_type' => $objectType,
            'theme_id' => $themeId,
            'variant_id' => "{$objectType}_{$themeId}",
        ];
    }

    foreach (['oven', 'coffee_machine', 'microwave'] as $objectType) {
        $variants = $themeId === 'cozy_cartoon' && $objectType === 'oven'
            ? ['cozy_hearth_oven', 'cozy_brick_oven']
            : ["{$themeId}_{$objectType}"];
        foreach ($variants as $variantId) {
            $themePlaceables[] = [
                'id' => $variantId,
                'base_type' => $objectType,
                'theme_id' => $themeId,
                'variant_id' => $variantId,
            ];
        }
    }
}

return [
    'themes' => $themeIds,
    'floor_swatches' => $floorSwatches,
    'wall_swatches' => $wallSwatches,
    'wall_variants' => $wallVariants,
    'themed_placeables' => $themePlaceables,
    'placeable_objects' => [
        'table',
        'chair',
        'counter',
        'oven',
        'coffee_machine',
        'microwave',
        'refrigerator',
        'woven_basket',
        'pantry_crate',
        'decor',
    ],
];
