<?php
declare(strict_types=1);
require_once __DIR__ . '/../../middleware/cors.php';
require_once __DIR__ . '/../../middleware/auth_guard.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/validator.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') jsonError('Method not allowed.', 405);
$body = json_decode((string)file_get_contents('php://input'), true);
$action = cleanString(is_array($body) ? ($body['action'] ?? '') : '', 16);
$staffId = cleanString(is_array($body) ? ($body['staffId'] ?? '') : '', 64);
if (!in_array($action, ['assign','rest','level','clean'], true) || $staffId === '') jsonError('Invalid staff action.', 400);

try {
    $pdo = db();
    $pdo->beginTransaction();
    $uid = (int)$_SESSION['user_id'];
    $find = $pdo->prepare('SELECT * FROM player_staff WHERE user_id = :uid AND staff_id = :sid');
    $find->execute(['uid' => $uid, 'sid' => $staffId]);
    $staff = $find->fetch();
    if (!$staff) jsonError('Staff member not found.', 404);
    if ($action === 'assign') {
        $slot = cleanString($body['slot'] ?? '', 16);
        if (!in_array($slot, ['maid','cashier','waiter','chef','bonus'], true)) jsonError('Invalid staff slot.', 400);
        $pdo->prepare('UPDATE player_staff SET status = \'Working\' WHERE user_id = :uid AND staff_id = :sid')
            ->execute(['uid' => $uid, 'sid' => $staffId]);
    } elseif ($action === 'rest') {
        $pdo->prepare('UPDATE player_staff SET status = CASE WHEN status = \'Resting\' THEN \'Working\' ELSE \'Resting\' END WHERE user_id = :uid AND staff_id = :sid')
            ->execute(['uid' => $uid, 'sid' => $staffId]);
    } elseif ($action === 'clean') {
        $gold = 12 + ((int)$staff['level'] - 1) * 3;
        $pdo->prepare('UPDATE player_profiles SET gold = gold + :gold, reputation = reputation + 2 WHERE user_id = :uid')
            ->execute(['gold' => $gold, 'uid' => $uid]);
        $pdo->commit();
        jsonSuccess(['cleaned' => true, 'goldEarned' => $gold]);
    } else {
        $level = (int)$staff['level'];
        if ($level >= 30) jsonError('Staff is at Max Lv. 30.', 409);
        $cost = 110 + ($level - 1) * 75;
        $profile = $pdo->prepare('SELECT gold FROM player_profiles WHERE user_id = :uid');
        $profile->execute(['uid' => $uid]);
        $gold = (int)($profile->fetch()['gold'] ?? 0);
        if ($gold < $cost) jsonError('Not enough Gold.', 403);
        $next = $level + 1;
        $base = (int)($staff['base_stamina'] ?? 100);
        $max = (int)round($base * (1 + ($next - 1) * 0.01));
        $pdo->prepare('UPDATE player_profiles SET gold = gold - :cost WHERE user_id = :uid')
            ->execute(['cost' => $cost, 'uid' => $uid]);
        $pdo->prepare('UPDATE player_staff SET level = :level, max_stamina = :max, stamina = :max WHERE user_id = :uid AND staff_id = :sid')
            ->execute(['level' => $next, 'max' => $max, 'uid' => $uid, 'sid' => $staffId]);
    }
    $pdo->commit();
    jsonSuccess(['action' => $action, 'staffId' => $staffId]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    jsonError('Unable to update staff.', 500);
}
