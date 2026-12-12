<?php
declare(strict_types=1);

if (!defined('GAME_RECIPES')) {
    define('GAME_RECIPES', [
        // Patisserie (Oven & Warmer)
        'honeyberry_tart' => [
            'id' => 'honeyberry_tart',
            'name' => 'Honeyberry Sun-Tart',
            'appliance' => 'oven',
            'wing' => 'bake',
            'unit_price' => 12,
            'batch_yield' => 3,
            'duration_sec' => 18,
            'xp_per_unit' => 5,
            'rep_per_unit' => 2,
            'first_discovery_gold' => 35,
            'first_discovery_rep' => 8,
            'ingredients' => ['honeyberry' => 1, 'golden_wheat' => 1, 'butter_pat' => 1],
        ],
        'moonberry_galette' => [
            'id' => 'moonberry_galette',
            'name' => 'Moonberry Galette',
            'appliance' => 'oven',
            'wing' => 'bake',
            'unit_price' => 16,
            'batch_yield' => 3,
            'duration_sec' => 22,
            'xp_per_unit' => 6,
            'rep_per_unit' => 3,
            'first_discovery_gold' => 45,
            'first_discovery_rep' => 10,
            'ingredients' => ['bramble_fig' => 1, 'honeyberry' => 1, 'golden_wheat' => 1, 'butter_pat' => 1],
        ],
        'golden_croissant' => [
            'id' => 'golden_croissant',
            'name' => 'Whisper-Puff Croissant',
            'appliance' => 'oven',
            'wing' => 'bake',
            'unit_price' => 10,
            'batch_yield' => 3,
            'duration_sec' => 16,
            'xp_per_unit' => 4,
            'rep_per_unit' => 2,
            'first_discovery_gold' => 28,
            'first_discovery_rep' => 6,
            'ingredients' => ['golden_wheat' => 1, 'butter_pat' => 1],
        ],
        'frost_petal_millefeuille' => [
            'id' => 'frost_petal_millefeuille',
            'name' => 'Frost-Petal Mille-Feuille',
            'appliance' => 'oven',
            'wing' => 'bake',
            'unit_price' => 18,
            'batch_yield' => 2,
            'duration_sec' => 24,
            'xp_per_unit' => 7,
            'rep_per_unit' => 3,
            'first_discovery_gold' => 50,
            'first_discovery_rep' => 12,
            'ingredients' => ['frost_petal' => 1, 'golden_wheat' => 1, 'oat_milk' => 1, 'dewdrop_sugar' => 1],
        ],
        'cinnamon_brioche' => [
            'id' => 'cinnamon_brioche',
            'name' => 'Cinnamon Cloud Brioche',
            'appliance' => 'oven',
            'wing' => 'bake',
            'unit_price' => 13,
            'batch_yield' => 3,
            'duration_sec' => 20,
            'xp_per_unit' => 5,
            'rep_per_unit' => 2,
            'first_discovery_gold' => 35,
            'first_discovery_rep' => 8,
            'ingredients' => ['golden_wheat' => 1, 'cinnamon_sugar' => 1, 'oat_milk' => 1],
        ],
        'oat_honey_boule' => [
            'id' => 'oat_honey_boule',
            'name' => 'Sun-Honey Oat Boule',
            'appliance' => 'oven',
            'wing' => 'bake',
            'unit_price' => 13,
            'batch_yield' => 3,
            'duration_sec' => 18,
            'xp_per_unit' => 5,
            'rep_per_unit' => 2,
            'first_discovery_gold' => 34,
            'first_discovery_rep' => 7,
            'ingredients' => ['whisper_oats' => 1, 'golden_wheat' => 1, 'amber_honey' => 1],
        ],
        'velvet_mug_cake' => [
            'id' => 'velvet_mug_cake',
            'name' => 'Velvet Bean Mug Cake',
            'appliance' => 'microwave',
            'wing' => 'bake',
            'unit_price' => 9,
            'batch_yield' => 2,
            'duration_sec' => 9,
            'xp_per_unit' => 3,
            'rep_per_unit' => 2,
            'first_discovery_gold' => 25,
            'first_discovery_rep' => 5,
            'ingredients' => ['golden_wheat' => 1, 'roasted_beans' => 1, 'cinnamon_sugar' => 1],
        ],
        'warm_berry_crumble' => [
            'id' => 'warm_berry_crumble',
            'name' => 'Sunstone Berry Crumble',
            'appliance' => 'microwave',
            'wing' => 'bake',
            'unit_price' => 10,
            'batch_yield' => 2,
            'duration_sec' => 10,
            'xp_per_unit' => 4,
            'rep_per_unit' => 2,
            'first_discovery_gold' => 28,
            'first_discovery_rep' => 6,
            'ingredients' => ['honeyberry' => 1, 'butter_pat' => 1, 'cinnamon_sugar' => 1],
        ],
        'cinnamon_toast_bites' => [
            'id' => 'cinnamon_toast_bites',
            'name' => 'Whisper-Toast Bites',
            'appliance' => 'microwave',
            'wing' => 'bake',
            'unit_price' => 8,
            'batch_yield' => 2,
            'duration_sec' => 8,
            'xp_per_unit' => 3,
            'rep_per_unit' => 2,
            'first_discovery_gold' => 24,
            'first_discovery_rep' => 5,
            'ingredients' => ['golden_wheat' => 1, 'butter_pat' => 1, 'cinnamon_sugar' => 1],
        ],

        // Hearthcraft (Stove)
        'dragon_breath_goulash' => [
            'id' => 'dragon_breath_goulash',
            'name' => 'Dragon-Breath Goulash',
            'appliance' => 'stove',
            'wing' => 'cook',
            'unit_price' => 15,
            'batch_yield' => 3,
            'duration_sec' => 20,
            'xp_per_unit' => 6,
            'rep_per_unit' => 3,
            'first_discovery_gold' => 42,
            'first_discovery_rep' => 9,
            'ingredients' => ['dragon_pepper' => 1, 'mooncap' => 1, 'ember_thyme' => 1],
        ],
        'velvet_morel_chowder' => [
            'id' => 'velvet_morel_chowder',
            'name' => 'Velvet Morel Chowder',
            'appliance' => 'stove',
            'wing' => 'cook',
            'unit_price' => 15,
            'batch_yield' => 3,
            'duration_sec' => 19,
            'xp_per_unit' => 6,
            'rep_per_unit' => 3,
            'first_discovery_gold' => 40,
            'first_discovery_rep' => 9,
            'ingredients' => ['velvet_morel' => 1, 'oat_milk' => 1, 'butter_pat' => 1, 'moondust_salt' => 1],
        ],
        'truffle_toadstool_risotto' => [
            'id' => 'truffle_toadstool_risotto',
            'name' => 'Truffle-Toadstool Risotto',
            'appliance' => 'stove',
            'wing' => 'cook',
            'unit_price' => 18,
            'batch_yield' => 3,
            'duration_sec' => 24,
            'xp_per_unit' => 7,
            'rep_per_unit' => 3,
            'first_discovery_gold' => 52,
            'first_discovery_rep' => 12,
            'ingredients' => ['glowcap_mushroom' => 1, 'moon_rice' => 1, 'clover_cheese' => 1, 'butter_pat' => 1],
        ],
        'bramble_herb_skillet' => [
            'id' => 'bramble_herb_skillet',
            'name' => 'Bramble-Herb Skillet',
            'appliance' => 'stove',
            'wing' => 'cook',
            'unit_price' => 13,
            'batch_yield' => 3,
            'duration_sec' => 16,
            'xp_per_unit' => 5,
            'rep_per_unit' => 2,
            'first_discovery_gold' => 36,
            'first_discovery_rep' => 8,
            'ingredients' => ['ember_thyme' => 1, 'whisper_sage' => 1, 'butter_pat' => 1, 'clover_cheese' => 1],
        ],
        'sunstone_harvest_bowl' => [
            'id' => 'sunstone_harvest_bowl',
            'name' => 'Sunstone Harvest Bowl',
            'appliance' => 'stove',
            'wing' => 'cook',
            'unit_price' => 12,
            'batch_yield' => 3,
            'duration_sec' => 14,
            'xp_per_unit' => 5,
            'rep_per_unit' => 2,
            'first_discovery_gold' => 32,
            'first_discovery_rep' => 7,
            'ingredients' => ['sunstone_fruit' => 1, 'whisper_oats' => 1, 'amber_honey' => 1],
        ],
        'mooncap_grain_porridge' => [
            'id' => 'mooncap_grain_porridge',
            'name' => 'Mooncap Hearth Porridge',
            'appliance' => 'stove',
            'wing' => 'cook',
            'unit_price' => 11,
            'batch_yield' => 3,
            'duration_sec' => 15,
            'xp_per_unit' => 4,
            'rep_per_unit' => 2,
            'first_discovery_gold' => 30,
            'first_discovery_rep' => 7,
            'ingredients' => ['mooncap' => 1, 'whisper_oats' => 1, 'moondust_salt' => 1],
        ],
        'woodland_fondue_pot' => [
            'id' => 'woodland_fondue_pot',
            'name' => "Forager's Fondue Feast",
            'appliance' => 'stove',
            'wing' => 'cook',
            'unit_price' => 19,
            'batch_yield' => 3,
            'duration_sec' => 25,
            'xp_per_unit' => 8,
            'rep_per_unit' => 4,
            'first_discovery_gold' => 55,
            'first_discovery_rep' => 14,
            'ingredients' => ['clover_cheese' => 1, 'golden_wheat' => 1, 'velvet_morel' => 1, 'ember_thyme' => 1],
        ],
        'starflower_glaze_medley' => [
            'id' => 'starflower_glaze_medley',
            'name' => 'Starflower Hearth Medley',
            'appliance' => 'stove',
            'wing' => 'cook',
            'unit_price' => 16,
            'batch_yield' => 3,
            'duration_sec' => 21,
            'xp_per_unit' => 6,
            'rep_per_unit' => 3,
            'first_discovery_gold' => 44,
            'first_discovery_rep' => 10,
            'ingredients' => ['starflower' => 1, 'bramble_fig' => 1, 'moon_rice' => 1, 'amber_honey' => 1],
        ],

        // Cauldron Brews (Cauldron & Coffee Brewer)
        'starlight_espresso' => [
            'id' => 'starlight_espresso',
            'name' => 'Starlight Espresso',
            'appliance' => 'coffee_machine',
            'wing' => 'cauldron',
            'unit_price' => 14,
            'batch_yield' => 3,
            'duration_sec' => 12,
            'xp_per_unit' => 5,
            'rep_per_unit' => 3,
            'first_discovery_gold' => 38,
            'first_discovery_rep' => 9,
            'ingredients' => ['roasted_beans' => 1, 'starlight_essence' => 1],
        ],
        'amber_honey_espresso' => [
            'id' => 'amber_honey_espresso',
            'name' => 'Amber Honey Roast',
            'appliance' => 'coffee_machine',
            'wing' => 'cauldron',
            'unit_price' => 11,
            'batch_yield' => 3,
            'duration_sec' => 11,
            'xp_per_unit' => 4,
            'rep_per_unit' => 2,
            'first_discovery_gold' => 30,
            'first_discovery_rep' => 6,
            'ingredients' => ['roasted_beans' => 1, 'amber_honey' => 1],
        ],
        'lavender_cloud_latte' => [
            'id' => 'lavender_cloud_latte',
            'name' => 'Lavender Cloud Latte',
            'appliance' => 'coffee_machine',
            'wing' => 'cauldron',
            'unit_price' => 14,
            'batch_yield' => 3,
            'duration_sec' => 14,
            'xp_per_unit' => 6,
            'rep_per_unit' => 3,
            'first_discovery_gold' => 40,
            'first_discovery_rep' => 9,
            'ingredients' => ['roasted_beans' => 1, 'oat_milk' => 1, 'whisper_lavender' => 1],
        ],
        'sunlit_oat_latte' => [
            'id' => 'sunlit_oat_latte',
            'name' => 'Sunlit Oat Latte',
            'appliance' => 'coffee_machine',
            'wing' => 'cauldron',
            'unit_price' => 11,
            'batch_yield' => 3,
            'duration_sec' => 12,
            'xp_per_unit' => 4,
            'rep_per_unit' => 2,
            'first_discovery_gold' => 28,
            'first_discovery_rep' => 6,
            'ingredients' => ['roasted_beans' => 1, 'oat_milk' => 1, 'cinnamon_sugar' => 1],
        ],
        'starlight_mint_mocha' => [
            'id' => 'starlight_mint_mocha',
            'name' => 'Starlight Mint Mocha',
            'appliance' => 'coffee_machine',
            'wing' => 'cauldron',
            'unit_price' => 15,
            'batch_yield' => 3,
            'duration_sec' => 15,
            'xp_per_unit' => 6,
            'rep_per_unit' => 3,
            'first_discovery_gold' => 42,
            'first_discovery_rep' => 10,
            'ingredients' => ['roasted_beans' => 1, 'starlight_mint' => 1, 'oat_milk' => 1],
        ],
        'moonlit_starflower_tea' => [
            'id' => 'moonlit_starflower_tea',
            'name' => 'Twilight Starflower Infusion',
            'appliance' => 'coffee_machine',
            'wing' => 'cauldron',
            'unit_price' => 16,
            'batch_yield' => 3,
            'duration_sec' => 16,
            'xp_per_unit' => 6,
            'rep_per_unit' => 3,
            'first_discovery_gold' => 45,
            'first_discovery_rep' => 10,
            'ingredients' => ['starflower' => 1, 'whisper_sage' => 1, 'starlight_essence' => 1],
        ],
        'dewdrop_blossom_nectar' => [
            'id' => 'dewdrop_blossom_nectar',
            'name' => 'Dewdrop Blossom Nectar',
            'appliance' => 'coffee_machine',
            'wing' => 'cauldron',
            'unit_price' => 14,
            'batch_yield' => 3,
            'duration_sec' => 14,
            'xp_per_unit' => 5,
            'rep_per_unit' => 3,
            'first_discovery_gold' => 38,
            'first_discovery_rep' => 8,
            'ingredients' => ['honeyberry' => 1, 'dewdrop_sugar' => 1, 'frost_petal' => 1],
        ],
        'sunstone_amber_elixir' => [
            'id' => 'sunstone_amber_elixir',
            'name' => 'Sunstone Citrus Cordial',
            'appliance' => 'coffee_machine',
            'wing' => 'cauldron',
            'unit_price' => 15,
            'batch_yield' => 3,
            'duration_sec' => 15,
            'xp_per_unit' => 6,
            'rep_per_unit' => 3,
            'first_discovery_gold' => 40,
            'first_discovery_rep' => 9,
            'ingredients' => ['sunstone_fruit' => 1, 'amber_honey' => 1, 'starlight_mint' => 1],
        ],
    ]);
}

if (!defined('GAME_CAULDRON_FORMULAS')) {
    define('GAME_CAULDRON_FORMULAS', [
        'synth_starlight_essence' => ['id' => 'synth_starlight_essence', 'output_id' => 'starlight_essence', 'output_type' => 'ingredient', 'inputs' => ['starflower', 'starlight_mint']],
        'synth_moondust_salt' => ['id' => 'synth_moondust_salt', 'output_id' => 'moondust_salt', 'output_type' => 'ingredient', 'inputs' => ['mooncap', 'cinnamon_sugar']],
        'synth_amber_honey' => ['id' => 'synth_amber_honey', 'output_id' => 'amber_honey', 'output_type' => 'ingredient', 'inputs' => ['honeyberry', 'honeyberry', 'sunstone_fruit']],
        'synth_dewdrop_sugar' => ['id' => 'synth_dewdrop_sugar', 'output_id' => 'dewdrop_sugar', 'output_type' => 'ingredient', 'inputs' => ['honeyberry', 'starlight_mint', 'cinnamon_sugar']],
        'synth_clover_cheese' => ['id' => 'synth_clover_cheese', 'output_id' => 'clover_cheese', 'output_type' => 'ingredient', 'inputs' => ['oat_milk', 'butter_pat', 'ember_thyme']],
        'synth_glowcap' => ['id' => 'synth_glowcap', 'output_id' => 'glowcap_mushroom', 'output_type' => 'ingredient', 'inputs' => ['mooncap', 'mooncap', 'starflower']],
        'evolve_starflower_seed' => ['id' => 'evolve_starflower_seed', 'output_id' => 'seed_starflower', 'output_type' => 'seed', 'inputs' => ['honeyberry', 'starlight_mint']],
        'evolve_mooncap_seed' => ['id' => 'evolve_mooncap_seed', 'output_id' => 'seed_mooncap', 'output_type' => 'seed', 'inputs' => ['golden_wheat', 'starlight_mint']],
        'evolve_sunstone_seed' => ['id' => 'evolve_sunstone_seed', 'output_id' => 'seed_sunstone', 'output_type' => 'seed', 'inputs' => ['honeyberry', 'honeyberry', 'golden_wheat']],
        'evolve_lavender_seed' => ['id' => 'evolve_lavender_seed', 'output_id' => 'seed_lavender', 'output_type' => 'seed', 'inputs' => ['starlight_mint', 'starlight_mint']],
        'evolve_frost_petal_seed' => ['id' => 'evolve_frost_petal_seed', 'output_id' => 'seed_frost_petal', 'output_type' => 'seed', 'inputs' => ['starflower', 'starflower', 'starlight_mint']],
        'synth_star_dust_fertilizer' => ['id' => 'synth_star_dust_fertilizer', 'output_id' => 'star_dust_fertilizer', 'output_type' => 'ingredient', 'inputs' => ['mossy_pebble', 'mossy_pebble', 'rune_verdant']],
        'synth_star_dust_fertilizer_alt' => ['id' => 'synth_star_dust_fertilizer_alt', 'output_id' => 'star_dust_fertilizer', 'output_type' => 'ingredient', 'inputs' => ['mossy_pebble', 'rune_breeze']],
    ]);
}

if (!defined('GAME_RUNE_FORMULAS')) {
    define('GAME_RUNE_FORMULAS', [
        'rune_hearth_craft' => ['id' => 'rune_hearth_craft', 'output_id' => 'rune_hearth', 'inputs' => ['cinnamon_sugar', 'golden_wheat', 'roasted_beans', 'dragon_pepper'], 'bonus_gold' => 45, 'bonus_rep' => 12],
        'rune_cinder_whisk_craft' => ['id' => 'rune_cinder_whisk_craft', 'output_id' => 'rune_cinder_whisk', 'inputs' => ['rune_hearth', 'butter_pat', 'ember_thyme', 'amber_honey'], 'bonus_gold' => 55, 'bonus_rep' => 14],
        'rune_verdant_craft' => ['id' => 'rune_verdant_craft', 'output_id' => 'rune_verdant', 'inputs' => ['honeyberry', 'starlight_mint', 'mooncap', 'ember_thyme'], 'bonus_gold' => 45, 'bonus_rep' => 12],
        'rune_bloomcraft_craft' => ['id' => 'rune_bloomcraft_craft', 'output_id' => 'rune_bloomcraft', 'inputs' => ['rune_verdant', 'whisper_lavender', 'bramble_fig', 'whisper_sage'], 'bonus_gold' => 55, 'bonus_rep' => 15],
        'rune_breeze_craft' => ['id' => 'rune_breeze_craft', 'output_id' => 'rune_breeze', 'inputs' => ['starflower', 'starlight_mint', 'whisper_oats', 'oat_milk'], 'bonus_gold' => 48, 'bonus_rep' => 12],
        'rune_tide_whisper_craft' => ['id' => 'rune_tide_whisper_craft', 'output_id' => 'rune_tide_whisper', 'inputs' => ['rune_breeze', 'frost_petal', 'moondust_salt', 'dewdrop_sugar'], 'bonus_gold' => 56, 'bonus_rep' => 14],
        'rune_starfall_craft' => ['id' => 'rune_starfall_craft', 'output_id' => 'rune_starfall', 'inputs' => ['starlight_essence', 'glowcap_mushroom', 'starflower', 'moondust_salt'], 'bonus_gold' => 70, 'bonus_rep' => 18],
        'rune_solstice_craft' => ['id' => 'rune_solstice_craft', 'output_id' => 'rune_solstice', 'inputs' => ['rune_hearth', 'rune_verdant', 'rune_breeze', 'starlight_essence'], 'bonus_gold' => 90, 'bonus_rep' => 25],
    ]);
}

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
    'moss_cobble',
    'celestial_parquet',
    'oriental_slate',
    'pastel_terrazzo',
    'japanese_tatami',
    'medieval_flagstone',
    'whimsical_moss_planks',
];
foreach ($themeIds as $themeId) {
    if ($themeId === 'cozy_cartoon') continue;
    foreach (['plank', 'checker', 'stone', 'mosaic'] as $pattern) {
        $floorSwatches[] = "{$themeId}_{$pattern}";
    }
}

$wallSwatches = [
    'parchment_wainscot',
    'sage_cottage',
    'berry_blossom',
    'twilight_stucco',
    'timber_plaster',
    'sage_brick',
    'starlight_trim',
    'cozy_cartoon_wainscot',
    'fantasy_stone',
    'celestial_arch',
    'oriental_lattice',
    'pastel_scallop',
    'japanese_shoji',
    'medieval_masonry',
    'whimsical_vines',
];
foreach ($themeIds as $themeId) {
    if ($themeId === 'cozy_cartoon') continue;
    foreach (['full_wall', 'window', 'door', 'pillar'] as $variant) {
        $wallSwatches[] = "{$themeId}_{$variant}";
    }
}

$wallVariants = [];
foreach ($wallSwatches as $swatchId) {
    $wallVariants[] = [
        'id' => $swatchId,
        'swatch_id' => $swatchId,
    ];
}

$themePlaceables = [];
foreach ($themeIds as $themeId) {
    foreach (['table', 'chair', 'counter', 'woven_basket', 'pantry_crate'] as $objectType) {
        $variants = ["{$objectType}_{$themeId}"];
        if ($themeId === 'cozy_cartoon' && $objectType === 'table') {
            $variants[] = 'cozy_peachdrop_table';
        }
        if ($themeId === 'cozy_cartoon' && $objectType === 'counter') {
            $variants[] = 'cozy_mintdrop_counter';
        }
        foreach ($variants as $variantId) {
            $themePlaceables[] = [
                'id' => $variantId,
                'base_type' => $objectType,
                'theme_id' => $themeId,
                'variant_id' => $variantId,
            ];
        }
    }

    foreach (['oven', 'stove', 'coffee_machine', 'microwave', 'refrigerator'] as $objectType) {
        $variants = ["{$themeId}_{$objectType}"];
        if ($themeId === 'cozy_cartoon' && $objectType === 'oven') {
            $variants = ['cozy_hearth_oven', 'cozy_brick_oven'];
        }
        if ($themeId === 'cozy_cartoon' && $objectType === 'coffee_machine') {
            $variants = ['cozy_mintdrop_coffee_machine', "{$themeId}_{$objectType}"];
        }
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
        'stove',
        'coffee_machine',
        'microwave',
        'refrigerator',
        'woven_basket',
        'pantry_crate',
        'decor',
        'entrance_tile',
        'exit_tile',
    ],
];
