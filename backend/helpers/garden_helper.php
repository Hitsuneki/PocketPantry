<?php
declare(strict_types=1);

const GARDEN_GRID_SIZE = 21;
const GARDEN_TOTEM_ROW = 10;
const GARDEN_TOTEM_COL = 10;

const GARDEN_SEED_CATALOG = [
    'seed_honeyberry' => ['ingredientId' => 'honeyberry', 'growSeconds' => 36, 'requiresCold' => 1],
    'seed_wheat' => ['ingredientId' => 'golden_wheat', 'growSeconds' => 30, 'requiresCold' => 0],
    'seed_mint' => ['ingredientId' => 'starlight_mint', 'growSeconds' => 42, 'requiresCold' => 1],
    'seed_starflower' => ['ingredientId' => 'starflower', 'growSeconds' => 48, 'requiresCold' => 0],
    'seed_mooncap' => ['ingredientId' => 'mooncap', 'growSeconds' => 48, 'requiresCold' => 1],
    'seed_sunstone' => ['ingredientId' => 'sunstone_fruit', 'growSeconds' => 54, 'requiresCold' => 1],
    'seed_glowcap' => ['ingredientId' => 'glowcap_mushroom', 'growSeconds' => 54, 'requiresCold' => 1],
    'seed_lavender' => ['ingredientId' => 'whisper_lavender', 'growSeconds' => 42, 'requiresCold' => 0],
    'seed_ember_thyme' => ['ingredientId' => 'ember_thyme', 'growSeconds' => 36, 'requiresCold' => 0],
    'seed_whisper_sage' => ['ingredientId' => 'whisper_sage', 'growSeconds' => 42, 'requiresCold' => 0],
    'seed_bramble_fig' => ['ingredientId' => 'bramble_fig', 'growSeconds' => 48, 'requiresCold' => 1],
    'seed_frost_petal' => ['ingredientId' => 'frost_petal', 'growSeconds' => 54, 'requiresCold' => 1],
    'seed_velvet_morel' => ['ingredientId' => 'velvet_morel', 'growSeconds' => 48, 'requiresCold' => 0],
];

function deterministicGrassVariant(int $userId, int $row, int $col): int
{
    $hash = (($userId * 73856093) ^ ($row * 19349663) ^ ($col * 83492791)) & 0x7fffffff;
    return $hash % 4;
}

function defaultToolTiers(): array
{
    return [
        'scythe' => 1,
        'rake' => 1,
        'hoe' => 1,
        'watering_can' => 1,
    ];
}

function addInventoryDelta(PDO $pdo, int $uid, string $itemId, string $category, int $delta, int $requiresCold = 0): void
{
    if ($delta === 0) return;
    $sel = $pdo->prepare('SELECT id, qty FROM inventory_items WHERE user_id = :uid AND item_id = :item_id LIMIT 1 FOR UPDATE');
    $sel->execute(['uid' => $uid, 'item_id' => $itemId]);
    $row = $sel->fetch();
    if ($row) {
        $nextQty = max(0, (int)$row['qty'] + $delta);
        $pdo->prepare('UPDATE inventory_items SET qty = :qty WHERE id = :id')
            ->execute(['qty' => $nextQty, 'id' => (int)$row['id']]);
    } elseif ($delta > 0) {
        $storage = $requiresCold ? 'basket' : 'pantry_crate';
        $expires = $requiresCold ? date('Y-m-d H:i:s', time() + 180) : null;
        $pdo->prepare(
            'INSERT INTO inventory_items (user_id, item_id, category, storage_location, requires_cold, qty, expires_at) VALUES (:uid, :item_id, :cat, :loc, :cold, :qty, :exp)'
        )->execute([
            'uid' => $uid,
            'item_id' => $itemId,
            'cat' => $category,
            'loc' => $storage,
            'cold' => $requiresCold,
            'qty' => $delta,
            'exp' => $expires,
        ]);
    }
}

/**
 * Lazily steps neglected unplanted soil back toward wild grassland:
 * tilled_soil (10m) -> raw_soil (20m) -> pebbly_soil (30m) -> grassland (fresh RNG variant 0..3).
 */
function syncGardenOvergrowth(PDO $pdo, int $userId): void
{
    $stmt = $pdo->prepare(
        'SELECT id, soil_state, TIMESTAMPDIFF(SECOND, untended_since, NOW()) AS elapsed_sec
         FROM garden_tiles
         WHERE user_id = :uid AND soil_state IN (\'tilled_soil\', \'raw_soil\', \'pebbly_soil\') AND untended_since IS NOT NULL'
    );
    $stmt->execute(['uid' => $userId]);
    $rows = $stmt->fetchAll();
    if (!$rows) return;

    $decayRules = [
        'tilled_soil' => ['next' => 'raw_soil', 'seconds' => 600],
        'raw_soil' => ['next' => 'pebbly_soil', 'seconds' => 1200],
        'pebbly_soil' => ['next' => 'grassland', 'seconds' => 1800],
    ];

    $updateDecayed = $pdo->prepare(
        'UPDATE garden_tiles
         SET soil_state = :state,
             grass_variant = COALESCE(:gv, grass_variant),
             untended_since = DATE_SUB(NOW(), INTERVAL :rem_sec SECOND),
             seed_id = NULL, is_watered = 0, fertilizer_type = NULL, planted_at = NULL, harvest_at = NULL
         WHERE id = :id'
    );
    $updateGrass = $pdo->prepare(
        'UPDATE garden_tiles
         SET soil_state = \'grassland\',
             grass_variant = :gv,
             untended_since = NULL,
             seed_id = NULL, is_watered = 0, fertilizer_type = NULL, planted_at = NULL, harvest_at = NULL
         WHERE id = :id'
    );

    foreach ($rows as $row) {
        $state = $row['soil_state'];
        $elapsed = (int)($row['elapsed_sec'] ?? 0);
        if ($elapsed <= 0) continue;
        $changed = false;
        $newVariant = null;

        for ($step = 0; $step < 3; $step++) {
            if (!isset($decayRules[$state])) break;
            $rule = $decayRules[$state];
            if ($elapsed < $rule['seconds']) break;
            $elapsed -= $rule['seconds'];
            $state = $rule['next'];
            $changed = true;
            if ($state === 'grassland') {
                $newVariant = random_int(0, 3);
                break;
            }
        }

        if ($changed) {
            if ($state === 'grassland') {
                $updateGrass->execute([
                    'gv' => $newVariant,
                    'id' => (int)$row['id'],
                ]);
            } else {
                $updateDecayed->bindValue(':state', $state);
                $updateDecayed->bindValue(':gv', null, PDO::PARAM_NULL);
                $updateDecayed->bindValue(':rem_sec', max(0, (int)$elapsed), PDO::PARAM_INT);
                $updateDecayed->bindValue(':id', (int)$row['id'], PDO::PARAM_INT);
                $updateDecayed->execute();
            }
        }
    }
}

function fetchGardenSnapshot(PDO $pdo, int $userId): array
{
    $tilesStmt = $pdo->prepare(
        'SELECT row_idx, col_idx, soil_state, grass_variant, seed_id, is_watered, fertilizer_type,
                UNIX_TIMESTAMP(planted_at) * 1000 AS planted_at_ms,
                UNIX_TIMESTAMP(harvest_at) * 1000 AS harvest_at_ms,
                UNIX_TIMESTAMP(untended_since) * 1000 AS untended_since_ms
         FROM garden_tiles WHERE user_id = :uid'
    );
    $tilesStmt->execute(['uid' => $userId]);
    $tiles = $tilesStmt->fetchAll();

    $profStmt = $pdo->prepare(
        'SELECT compost_points, garden_tool_tiers, active_totem_rune FROM player_profiles WHERE user_id = :uid LIMIT 1'
    );
    $profStmt->execute(['uid' => $userId]);
    $prof = $profStmt->fetch() ?: [];

    $tiers = defaultToolTiers();
    if (!empty($prof['garden_tool_tiers'])) {
        $decoded = json_decode((string)$prof['garden_tool_tiers'], true);
        if (is_array($decoded)) $tiers = array_merge($tiers, $decoded);
    }

    return [
        'gardenTiles' => $tiles,
        'compostPoints' => (int)($prof['compost_points'] ?? 0),
        'gardenToolTiers' => $tiers,
        'activeTotemRune' => $prof['active_totem_rune'] ?? null,
    ];
}
