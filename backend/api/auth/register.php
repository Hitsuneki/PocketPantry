<?php
declare(strict_types=1);
require_once __DIR__ . '/../../middleware/cors.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/validator.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') jsonError('Method not allowed.', 405);
$body = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($body)) jsonError('Invalid JSON body.', 400);
$username = cleanString($body['username'] ?? '', 50);
$email = filter_var(cleanString($body['email'] ?? '', 120), FILTER_VALIDATE_EMAIL);
$cafeName = cleanString($body['cafeName'] ?? '', 80);
$password = is_string($body['password'] ?? null) ? (string)$body['password'] : '';
if ($username === '' || !$email || $cafeName === '' || strlen($password) < 8) {
    jsonError('Username, valid email, café name, and a password of at least 8 characters are required.', 400);
}

try {
    $pdo = db();
    $pdo->beginTransaction();
    $exists = $pdo->prepare('SELECT id FROM users WHERE username = :username OR email = :email LIMIT 1');
    $exists->execute(['username' => $username, 'email' => $email]);
    if ($exists->fetch()) {
        $pdo->rollBack();
        jsonError('Username or email is already registered.', 409);
    }
    $insert = $pdo->prepare(
        "INSERT INTO users (username, email, password_hash, tutorial_completed, tutorial_skipped, tutorial_step, tutorial_bonus_claimed) VALUES (:username, :email, :password_hash, 0, 0, 'welcome_macro', 0)"
    );
    $insert->execute([
        'username' => $username,
        'email' => $email,
        'password_hash' => password_hash($password, PASSWORD_DEFAULT),
    ]);
    $uid = (int)$pdo->lastInsertId();
    $pdo->prepare("INSERT INTO user_unlocked_themes (user_id, theme_id) VALUES (:uid, 'cozy_cartoon')")
        ->execute(['uid' => $uid]);

    $profile = $pdo->prepare('INSERT INTO player_profiles (user_id, cafe_name, level, xp, gold, reputation) VALUES (:uid, :name, 1, 20, 320, 15)');
    $profile->execute(['uid' => $uid, 'name' => $cafeName]);

    $tile = $pdo->prepare("INSERT INTO cafe_tiles (user_id, grid_type, row_idx, col_idx, swatch_id, object_type, facing) VALUES (:uid, 'floor', :row, :col, 'honey_oak', :object, :facing)");
    $defaultTiles = [
        [0, 0, 'woven_basket', 'S'],
        [0, 1, 'refrigerator', 'S'],
        [0, 2, 'oven', 'E'],
        [0, 3, 'microwave', 'S'],
        [0, 4, 'coffee_machine', 'E'],
        [2, 0, 'counter', 'E'],
        [2, 1, 'counter', 'E'],
        [2, 2, 'counter', 'E'],
        [2, 4, 'pantry_crate', 'W'],
        [5, 8, 'chair', 'S'],
        [5, 9, 'table', 'S'],
        [9, 1, 'chair', 'S'],
        [9, 2, 'table', 'S'],
        [9, 3, 'chair', 'N'],
        [9, 8, 'chair', 'S'],
        [9, 9, 'table', 'S'],
        [9, 10, 'chair', 'N'],
    ];
    foreach ($defaultTiles as $item) {
        $tile->execute(['uid' => $uid, 'row' => $item[0], 'col' => $item[1], 'object' => $item[2], 'facing' => $item[3]]);
    }

    $wallTile = $pdo->prepare("INSERT INTO cafe_tiles (user_id, grid_type, row_idx, col_idx, swatch_id, object_type, facing) VALUES (:uid, 'wall', 0, 0, 'parchment_wainscot', NULL, 'S')");
    $wallTile->execute(['uid' => $uid]);

    $tileLookup = $pdo->prepare("SELECT id FROM cafe_tiles WHERE user_id = :uid AND grid_type = 'floor' AND row_idx = :row AND col_idx = :col");
    $appInsert = $pdo->prepare('INSERT INTO appliances (user_id, tile_id, appliance_type, level) VALUES (:uid, :tile, :type, 1)');
    $slot = $pdo->prepare('INSERT INTO appliance_slots (appliance_id, slot_index, recipe_id, started_at, completes_at) VALUES (:aid, :idx, NULL, NULL, NULL)');
    foreach ([[0, 2, 'oven'], [0, 3, 'microwave'], [0, 4, 'coffee_machine']] as $app) {
        $tileLookup->execute(['uid' => $uid, 'row' => $app[0], 'col' => $app[1]]);
        $tileId = (int)($tileLookup->fetch()['id'] ?? 0);
        $appInsert->execute(['uid' => $uid, 'tile' => $tileId ?: null, 'type' => $app[2]]);
        $applianceId = (int)$pdo->lastInsertId();
        $slot->execute(['aid' => $applianceId, 'idx' => 0]);
        $slot->execute(['aid' => $applianceId, 'idx' => 1]);
    }

    $inventory = $pdo->prepare("INSERT INTO inventory_items (user_id, item_id, category, storage_location, requires_cold, qty) VALUES (:uid, :item, 'ingredient', :storage, :cold, :qty)");
    foreach ([
        ['honeyberry', 'refrigerator', 1, 5],
        ['butter_pat', 'refrigerator', 1, 5],
        ['oat_milk', 'refrigerator', 1, 5],
        ['mooncap', 'refrigerator', 1, 4],
        ['golden_wheat', 'pantry_crate', 0, 6],
        ['roasted_beans', 'pantry_crate', 0, 5],
        ['cinnamon_sugar', 'pantry_crate', 0, 5],
        ['whisper_oats', 'pantry_crate', 0, 4],
        ['moondust_salt', 'pantry_crate', 0, 4],
        ['starlight_mint', 'pantry_crate', 0, 4],
        ['ember_thyme', 'pantry_crate', 0, 3],
        ['dragon_pepper', 'pantry_crate', 0, 2],
        ['starflower', 'pantry_crate', 0, 2],
    ] as $item) {
        $inventory->execute(['uid' => $uid, 'item' => $item[0], 'storage' => $item[1], 'cold' => $item[2], 'qty' => $item[3]]);
    }

    $seedInventory = $pdo->prepare("INSERT INTO inventory_items (user_id, item_id, category, storage_location, requires_cold, qty) VALUES (:uid, :item, 'seed', 'satchel', 0, :qty)");
    foreach ([
        ['seed_honeyberry', 5],
        ['seed_wheat', 6],
        ['seed_mint', 4],
    ] as $seedItem) {
        $seedInventory->execute(['uid' => $uid, 'item' => $seedItem[0], 'qty' => $seedItem[1]]);
    }

    foreach ([['satchel',500],['refrigerator',30],['woven_basket',20],['pantry_crate',25]] as $container) {
        $storage = $pdo->prepare('INSERT INTO storage_containers (user_id, container_type, max_capacity) VALUES (:uid, :type, :capacity)');
        $storage->execute(['uid' => $uid, 'type' => $container[0], 'capacity' => $container[1]]);
    }
    $stock = $pdo->prepare("INSERT INTO cafe_shelf_stock (user_id, recipe_id, stock_qty, unit_price) VALUES (:uid, 'honeyberry_tart', 4, 12)");
    $stock->execute(['uid' => $uid]);

    $unlock = $pdo->prepare('INSERT IGNORE INTO player_unlocks (user_id, unlock_type, code_id) VALUES (:uid, :type, :id)');
    foreach ([['recipe','honeyberry_tart'],['recipe','mooncap_grain_porridge'],['recipe','sunlit_oat_latte']] as $value) {
        $unlock->execute(['uid' => $uid, 'type' => $value[0], 'id' => $value[1]]);
    }

    $plot = $pdo->prepare('INSERT INTO garden_plots (user_id, plot_index) VALUES (:uid, :idx)');
    for ($idx = 0; $idx < 6; $idx++) $plot->execute(['uid' => $uid, 'idx' => $idx]);

    $staff = $pdo->prepare('INSERT INTO player_staff (user_id, staff_code, role, level, base_stamina, current_stamina, is_working) VALUES (:uid, :sid, :role, 1, 100, 100, :working)');
    foreach ([['pip','maid',1],['bramwell','cashier',0],['finch','waiter',1],['sage','chef',0]] as $member) {
        $staff->execute(['uid' => $uid, 'sid' => $member[0], 'role' => $member[1], 'working' => $member[2]]);
    }

    $pdo->commit();
    if (session_status() !== PHP_SESSION_ACTIVE) session_start();
    session_regenerate_id(true);
    $_SESSION['user_id'] = $uid;
    $_SESSION['username'] = $username;
    $_SESSION['role'] = 'user';
    jsonSuccess([
        'user' => [
            'id' => $uid,
            'username' => $username,
            'cafeName' => $cafeName,
            'role' => 'user',
            'isAdmin' => false,
            'is_dev' => 0,
            'dev_unlocks_active' => 0,
            'tutorial_completed' => false,
            'tutorial_skipped' => false,
            'tutorial_step' => 'welcome_macro',
        ],
    ], 201);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    error_log('Account registration failed: ' . $error->getMessage());
    jsonError('Unable to create café account.', 500);
}
