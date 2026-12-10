<?php
declare(strict_types=1);
require_once __DIR__ . '/../../middleware/cors.php';
require_once __DIR__ . '/../../middleware/auth_guard.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/validator.php';
require_once __DIR__ . '/../../helpers/garden_helper.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    jsonError('Method not allowed.', 405);
}

$body = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($body)) {
    jsonError('Invalid request body.', 400);
}

$action = cleanString($body['action'] ?? '', 24);
$validActions = [
    'mow',
    'clear_pebbles',
    'till',
    'plant',
    'water',
    'fertilize',
    'harvest',
    'craft_compost',
    'upgrade_tool',
    'socket_totem',
];
if (!in_array($action, $validActions, true)) {
    jsonError('Invalid garden action.', 400);
}

try {
    $pdo = db();
    $pdo->beginTransaction();
    $uid = (int)$_SESSION['user_id'];

    // Lazily evaluate untended soil decay before any mutation
    syncGardenOvergrowth($pdo, $uid);

    $profStmt = $pdo->prepare(
        'SELECT gold, compost_points, garden_tool_tiers, active_totem_rune FROM player_profiles WHERE user_id = :uid LIMIT 1 FOR UPDATE'
    );
    $profStmt->execute(['uid' => $uid]);
    $profile = $profStmt->fetch();
    if (!$profile) {
        $pdo->rollBack();
        jsonError('Player profile not found.', 404);
    }

    $toolTiers = defaultToolTiers();
    if (!empty($profile['garden_tool_tiers'])) {
        $decodedTiers = json_decode((string)$profile['garden_tool_tiers'], true);
        if (is_array($decodedTiers)) {
            $toolTiers = array_merge($toolTiers, $decodedTiers);
        }
    }
    $compostPoints = (int)$profile['compost_points'];
    $activeTotemRune = $profile['active_totem_rune'] ?? null;
    $gold = (int)$profile['gold'];

    if ($action === 'craft_compost') {
        $spoiledUsed = max(0, (int)($body['spoiledCount'] ?? 0));
        $clippingsUsed = max(0, (int)($body['clippingsCount'] ?? 0));
        $convertBatch = !empty($body['convertBatch']);

        if ($spoiledUsed > 0) {
            $pdo->prepare('DELETE FROM inventory_items WHERE user_id = :uid AND category = \'spoiled\'')
                ->execute(['uid' => $uid]);
            $compostPoints += $spoiledUsed * 35;
        }
        if ($clippingsUsed > 0) {
            $clipStmt = $pdo->prepare('SELECT id, qty FROM inventory_items WHERE user_id = :uid AND item_id = \'grass_clippings\' LIMIT 1 FOR UPDATE');
            $clipStmt->execute(['uid' => $uid]);
            $clipRow = $clipStmt->fetch();
            $haveClip = $clipRow ? (int)$clipRow['qty'] : 0;
            $useClip = min($haveClip, $clippingsUsed);
            if ($useClip > 0) {
                $pdo->prepare('UPDATE inventory_items SET qty = qty - :used WHERE id = :id')
                    ->execute(['used' => $useClip, 'id' => (int)$clipRow['id']]);
                $compostPoints += $useClip * 20;
            }
        }

        $fertilizerCrafted = 0;
        if ($convertBatch && $compostPoints >= 100) {
            $fertilizerCrafted = intdiv($compostPoints, 100);
            $compostPoints %= 100;
            addInventoryDelta($pdo, $uid, 'rich_loam_fertilizer', 'ingredient', $fertilizerCrafted, 0);
        }

        $pdo->prepare('UPDATE player_profiles SET compost_points = :pts WHERE user_id = :uid')
            ->execute(['pts' => $compostPoints, 'uid' => $uid]);
        $pdo->commit();
        jsonSuccess([
            'action' => $action,
            'compostPoints' => $compostPoints,
            'fertilizerCrafted' => $fertilizerCrafted,
            'garden' => fetchGardenSnapshot($pdo, $uid),
        ]);
    }

    if ($action === 'upgrade_tool') {
        $toolKey = cleanString($body['toolKey'] ?? '', 24);
        if (!isset($toolTiers[$toolKey])) {
            $pdo->rollBack();
            jsonError('Invalid tool key.', 400);
        }
        $currTier = (int)$toolTiers[$toolKey];
        if ($currTier >= 3) {
            $pdo->rollBack();
            jsonError('Tool already at Starlight max tier.', 409);
        }
        $cost = $currTier === 1 ? 120 : 280;
        if ($gold < $cost) {
            $pdo->rollBack();
            jsonError('Not enough Gold for tool upgrade.', 409);
        }
        $toolTiers[$toolKey] = $currTier + 1;
        $pdo->prepare('UPDATE player_profiles SET gold = gold - :cost, garden_tool_tiers = :tiers WHERE user_id = :uid')
            ->execute([
                'cost' => $cost,
                'tiers' => json_encode($toolTiers, JSON_THROW_ON_ERROR),
                'uid' => $uid,
            ]);
        $pdo->commit();
        jsonSuccess([
            'action' => $action,
            'toolKey' => $toolKey,
            'newTier' => $toolTiers[$toolKey],
            'garden' => fetchGardenSnapshot($pdo, $uid),
        ]);
    }

    if ($action === 'socket_totem') {
        $runeId = cleanString($body['runeId'] ?? '', 64);
        if ($runeId === '') {
            $activeTotemRune = null;
        } else {
            $runeStmt = $pdo->prepare('SELECT id, qty FROM inventory_items WHERE user_id = :uid AND item_id = :rid AND category = \'rune\' LIMIT 1 FOR UPDATE');
            $runeStmt->execute(['uid' => $uid, 'rid' => $runeId]);
            $runeRow = $runeStmt->fetch();
            if ($runeRow && (int)$runeRow['qty'] > 0) {
                $pdo->prepare('UPDATE inventory_items SET qty = qty - 1 WHERE id = :id')
                    ->execute(['id' => (int)$runeRow['id']]);
            }
            $activeTotemRune = $runeId;
        }
        $pdo->prepare('UPDATE player_profiles SET active_totem_rune = :rune WHERE user_id = :uid')
            ->execute(['rune' => $activeTotemRune, 'uid' => $uid]);
        $pdo->commit();
        jsonSuccess([
            'action' => $action,
            'activeTotemRune' => $activeTotemRune,
            'garden' => fetchGardenSnapshot($pdo, $uid),
        ]);
    }

    // Tile-based sweep actions
    $rawTiles = is_array($body['tiles'] ?? null) ? $body['tiles'] : [];
    if (count($rawTiles) === 0 || count($rawTiles) > 9) {
        $pdo->rollBack();
        jsonError('Select 1 to 9 garden tiles.', 400);
    }

    $tiles = [];
    $seenKeys = [];
    foreach ($rawTiles as $coord) {
        if (!is_array($coord)) continue;
        $r = cleanInt($coord['row'] ?? null, 0, GARDEN_GRID_SIZE - 1);
        $c = cleanInt($coord['col'] ?? null, 0, GARDEN_GRID_SIZE - 1);
        if ($r === null || $c === null) {
            $pdo->rollBack();
            jsonError('Invalid tile coordinates.', 400);
        }
        $key = "{$r},{$c}";
        if (isset($seenKeys[$key])) continue;
        $seenKeys[$key] = true;
        $tiles[] = ['row' => $r, 'col' => $c];
    }

    $toolTierMap = [
        'mow' => (int)$toolTiers['scythe'],
        'clear_pebbles' => (int)$toolTiers['rake'],
        'till' => (int)$toolTiers['hoe'],
        'water' => (int)$toolTiers['watering_can'],
        'plant' => 3,
        'fertilize' => 3,
        'harvest' => 9,
    ];
    $maxForTier = match ($toolTierMap[$action] ?? 1) {
        1 => 1,
        2 => 3,
        default => 9,
    };
    if (in_array($action, ['mow', 'clear_pebbles', 'till', 'water'], true) && count($tiles) > $maxForTier) {
        $pdo->rollBack();
        jsonError('Sweep exceeds current tool tier AoE.', 400);
    }

    $seedId = cleanString($body['seedId'] ?? '', 64);
    $fertilizerType = cleanString($body['fertilizerType'] ?? '', 32);

    $lockStmt = $pdo->prepare(
        'SELECT row_idx, col_idx, soil_state, grass_variant, seed_id, is_watered, fertilizer_type,
                UNIX_TIMESTAMP(planted_at) AS planted_ts,
                UNIX_TIMESTAMP(harvest_at) AS harvest_ts,
                UNIX_TIMESTAMP(untended_since) AS untended_ts
         FROM garden_tiles WHERE user_id = :uid AND row_idx = :r AND col_idx = :c LIMIT 1 FOR UPDATE'
    );
    $upsertStmt = $pdo->prepare(
        'INSERT INTO garden_tiles (user_id, row_idx, col_idx, soil_state, grass_variant, seed_id, is_watered, fertilizer_type, planted_at, harvest_at, untended_since)
         VALUES (:uid, :r, :c, :state, :gv, :seed, :water, :fert, FROM_UNIXTIME(:planted), FROM_UNIXTIME(:harvest), FROM_UNIXTIME(:untended))
         ON DUPLICATE KEY UPDATE
           soil_state = VALUES(soil_state),
           grass_variant = VALUES(grass_variant),
           seed_id = VALUES(seed_id),
           is_watered = VALUES(is_watered),
           fertilizer_type = VALUES(fertilizer_type),
           planted_at = VALUES(planted_at),
           harvest_at = VALUES(harvest_at),
           untended_since = VALUES(untended_since)'
    );

    $nowTs = time();
    $rewards = [];
    $affected = 0;

    foreach ($tiles as $coord) {
        $r = $coord['row'];
        $c = $coord['col'];
        $lockStmt->execute(['uid' => $uid, 'r' => $r, 'c' => $c]);
        $existing = $lockStmt->fetch();

        $soilState = $existing ? $existing['soil_state'] : 'grassland';
        $grassVariant = $existing ? (int)$existing['grass_variant'] : deterministicGrassVariant($uid, $r, $c);
        $currSeed = $existing ? $existing['seed_id'] : null;
        $isWatered = $existing ? (int)$existing['is_watered'] : 0;
        $currFert = $existing ? $existing['fertilizer_type'] : null;
        $plantedAt = $existing && $existing['planted_ts'] ? (int)$existing['planted_ts'] : null;
        $harvestAt = $existing && $existing['harvest_ts'] ? (int)$existing['harvest_ts'] : null;
        $untendedSince = $existing && $existing['untended_ts'] ? (int)$existing['untended_ts'] : null;

        if ($action === 'mow' && $soilState === 'grassland') {
            $clipQty = random_int(1, 2);
            $rewards['grass_clippings'] = ($rewards['grass_clippings'] ?? 0) + $clipQty;
            addInventoryDelta($pdo, $uid, 'grass_clippings', 'ingredient', $clipQty, 0);
            if (random_int(1, 100) <= 15) {
                $starterSeeds = ['seed_honeyberry', 'seed_wheat', 'seed_mint'];
                $bonusSeed = $starterSeeds[array_rand($starterSeeds)];
                $rewards[$bonusSeed] = ($rewards[$bonusSeed] ?? 0) + 1;
                addInventoryDelta($pdo, $uid, $bonusSeed, 'seed', 1, 0);
            }
            $soilState = 'pebbly_soil';
            $untendedSince = $nowTs;
            $affected++;
        } elseif ($action === 'clear_pebbles' && $soilState === 'pebbly_soil') {
            $pebQty = random_int(1, 2);
            $rewards['mossy_pebble'] = ($rewards['mossy_pebble'] ?? 0) + $pebQty;
            addInventoryDelta($pdo, $uid, 'mossy_pebble', 'ingredient', $pebQty, 0);
            $soilState = 'raw_soil';
            $untendedSince = $nowTs;
            $affected++;
        } elseif ($action === 'till' && $soilState === 'raw_soil') {
            $soilState = 'tilled_soil';
            $untendedSince = $nowTs;
            $affected++;
        } elseif ($action === 'plant' && $soilState === 'tilled_soil') {
            $seedMeta = GARDEN_SEED_CATALOG[$seedId] ?? null;
            if (!$seedMeta) continue;
            $growSec = (int)$seedMeta['growSeconds'];
            $inTotem = $activeTotemRune && abs($r - GARDEN_TOTEM_ROW) <= 1 && abs($c - GARDEN_TOTEM_COL) <= 1;
            if ($inTotem) {
                $growSec = max(10, (int)round($growSec * 0.85));
            }
            addInventoryDelta($pdo, $uid, $seedId, 'seed', -1, 0);
            $soilState = 'planted';
            $currSeed = $seedId;
            $isWatered = $inTotem ? 1 : 0;
            $currFert = null;
            $plantedAt = $nowTs;
            $harvestAt = $nowTs + $growSec;
            $untendedSince = null;
            $affected++;
        } elseif ($action === 'water' && $soilState === 'planted' && !$isWatered && $plantedAt && $harvestAt) {
            $rem = max(0, $harvestAt - $nowTs);
            $isWatered = 1;
            $harvestAt = $nowTs + (int)floor($rem * 0.75);
            $affected++;
        } elseif ($action === 'fertilize' && $soilState === 'planted' && !$currFert && $plantedAt && $harvestAt) {
            if (!in_array($fertilizerType, ['rich_loam', 'star_dust'], true)) continue;
            $totalSpan = max(1, $harvestAt - $plantedAt);
            $pct = ($nowTs - $plantedAt) / $totalSpan;
            if ($pct > 0.85) continue;
            $fertItemId = $fertilizerType === 'star_dust' ? 'star_dust_fertilizer' : 'rich_loam_fertilizer';
            addInventoryDelta($pdo, $uid, $fertItemId, 'ingredient', -1, 0);
            $currFert = $fertilizerType;
            $affected++;
        } elseif ($action === 'harvest' && $soilState === 'planted' && $harvestAt && $harvestAt <= $nowTs) {
            $seedMeta = GARDEN_SEED_CATALOG[$currSeed] ?? null;
            if ($seedMeta) {
                $baseQty = random_int(2, 4);
                if ($currFert === 'rich_loam') {
                    $baseQty = (int)ceil($baseQty * 1.5);
                } elseif ($currFert === 'star_dust') {
                    $baseQty *= 2;
                }
                $ingId = $seedMeta['ingredientId'];
                $rewards[$ingId] = ($rewards[$ingId] ?? 0) + $baseQty;
                addInventoryDelta($pdo, $uid, $ingId, 'ingredient', $baseQty, (int)$seedMeta['requiresCold']);

                $runeChance = 20 + ($currFert === 'star_dust' ? 15 : 0);
                if (random_int(1, 100) <= $runeChance) {
                    $rewards['rune_verdant'] = ($rewards['rune_verdant'] ?? 0) + 1;
                    addInventoryDelta($pdo, $uid, 'rune_verdant', 'rune', 1, 0);
                }
            }
            $soilState = 'raw_soil';
            $currSeed = null;
            $isWatered = 0;
            $currFert = null;
            $plantedAt = null;
            $harvestAt = null;
            $untendedSince = $nowTs;
            $affected++;
        } else {
            continue;
        }

        $upsertStmt->execute([
            'uid' => $uid,
            'r' => $r,
            'c' => $c,
            'state' => $soilState,
            'gv' => $grassVariant,
            'seed' => $currSeed,
            'water' => $isWatered,
            'fert' => $currFert,
            'planted' => $plantedAt,
            'harvest' => $harvestAt,
            'untended' => $untendedSince,
        ]);
    }

    $pdo->commit();
    jsonSuccess([
        'action' => $action,
        'affected' => $affected,
        'rewards' => $rewards,
        'garden' => fetchGardenSnapshot($pdo, $uid),
    ]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Garden action failed: ' . $error->getMessage());
    jsonError('Unable to perform garden action.', 500);
}
