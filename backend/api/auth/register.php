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
    $insert = $pdo->prepare('INSERT INTO users (username, email, password_hash) VALUES (:username, :email, :password_hash)');
    $insert->execute([
        'username' => $username,
        'email' => $email,
        'password_hash' => password_hash($password, PASSWORD_DEFAULT),
    ]);
    $uid = (int)$pdo->lastInsertId();

    $profile = $pdo->prepare('INSERT INTO player_profiles (user_id, cafe_name, level, xp, gold, reputation) VALUES (:uid, :name, 1, 20, 320, 15)');
    $profile->execute(['uid' => $uid, 'name' => $cafeName]);

    $tile = $pdo->prepare('INSERT INTO cafe_tiles (user_id, grid_type, row_idx, col_idx, swatch_id, object_type, facing) VALUES (:uid, \'floor\', :row, :col, :floor, :object, :facing)');
    foreach ([[2,2,'counter','S'],[5,4,'table','S'],[5,3,'chair','E'],[5,5,'chair','W'],[1,2,'oven','S']] as $item) {
        $tile->execute(['uid' => $uid, 'row' => $item[0], 'col' => $item[1], 'floor' => 'cream_checker', 'object' => $item[2], 'facing' => $item[3]]);
    }
    $ovenTile = $pdo->prepare('SELECT id FROM cafe_tiles WHERE user_id = :uid AND grid_type = \'floor\' AND row_idx = 1 AND col_idx = 2');
    $ovenTile->execute(['uid' => $uid]);
    $ovenTileId = (int)($ovenTile->fetch()['id'] ?? 0);
    $oven = $pdo->prepare('INSERT INTO appliances (user_id, tile_id, appliance_type, level) VALUES (:uid, :tile, \'oven\', 1)');
    $oven->execute(['uid' => $uid, 'tile' => $ovenTileId ?: null]);
    $applianceId = (int)$pdo->lastInsertId();
    $slot = $pdo->prepare('INSERT INTO appliance_slots (appliance_id, slot_index, recipe_id, started_at, completes_at) VALUES (:aid, :idx, NULL, NULL, NULL)');
    $slot->execute(['aid' => $applianceId, 'idx' => 0]);
    $slot->execute(['aid' => $applianceId, 'idx' => 1]);

    $inventory = $pdo->prepare('INSERT INTO inventory_items (user_id, item_id, category, storage_location, requires_cold, qty) VALUES (:uid, :item, \'ingredient\', \'satchel\', :cold, :qty)');
    foreach ([['honeyberry',8,1],['golden_wheat',10,0],['butter_pat',8,1],['roasted_beans',7,0],['oat_milk',8,1],['cinnamon_sugar',7,0],['starlight_mint',6,0]] as $item) {
        $inventory->execute(['uid' => $uid, 'item' => $item[0], 'qty' => $item[1], 'cold' => $item[2]]);
    }

    foreach ([['satchel',500],['refrigerator',30],['woven_basket',20]] as $container) {
        $storage = $pdo->prepare('INSERT INTO storage_containers (user_id, container_type, max_capacity) VALUES (:uid, :type, :capacity)');
        $storage->execute(['uid' => $uid, 'type' => $container[0], 'capacity' => $container[1]]);
    }
    $stock = $pdo->prepare('INSERT INTO cafe_shelf_stock (user_id, recipe_id, stock_qty, unit_price) VALUES (:uid, \'honeyberry_tart\', 8, 2)');
    $stock->execute(['uid' => $uid]);

    $unlock = $pdo->prepare('INSERT INTO player_unlocks (user_id, unlock_type, code_id) VALUES (:uid, :type, :id)');
    foreach ([['recipe','honeyberry_tart'],['recipe','berry_tart']] as $value) $unlock->execute(['uid' => $uid, 'type' => $value[0], 'id' => $value[1]]);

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
    jsonSuccess(['user' => ['id' => $uid, 'username' => $username, 'cafeName' => $cafeName]], 201);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    error_log('Account registration failed: ' . $error->getMessage());
    jsonError('Unable to create café account.', 500);
}
