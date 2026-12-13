<?php
declare(strict_types=1);
require_once __DIR__ . '/../../middleware/cors.php';
require_once __DIR__ . '/../../middleware/auth_guard.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/auth_helper.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') jsonError('Method not allowed.', 405);
$body = json_decode((string)file_get_contents('php://input'), true);
$themeId = is_array($body) ? (string)($body['theme_id'] ?? '') : '';
$catalog = [
    'pastel' => ['level' => 3, 'gold' => 400, 'platinum' => 4],
    'oriental' => ['level' => 5, 'gold' => 700, 'platinum' => 7],
    'japanese' => ['level' => 8, 'gold' => 1100, 'platinum' => 10],
    'medieval' => ['level' => 12, 'gold' => 1600, 'platinum' => 14],
    'fantasy' => ['level' => 16, 'gold' => 2200, 'platinum' => 18],
    'whimsical' => ['level' => 20, 'gold' => 3000, 'platinum' => 24],
    'celestial' => ['level' => 25, 'gold' => 4200, 'platinum' => 32],
];
if (!isset($catalog[$themeId])) jsonError('That theme is not available.', 400);
try {
    $pdo = db(); $pdo->beginTransaction(); $uid = (int)$_SESSION['user_id']; $item = $catalog[$themeId];
    $q = $pdo->prepare('SELECT p.level,p.gold,u.platinum_coins FROM player_profiles p JOIN users u ON u.id=p.user_id WHERE p.user_id=:uid FOR UPDATE');
    $q->execute(['uid' => $uid]); $wallet = $q->fetch();
    if (!$wallet) { $pdo->rollBack(); jsonError('Player profile not found.', 404); }
    $owned = $pdo->prepare('SELECT 1 FROM user_unlocked_themes WHERE user_id=:uid AND theme_id=:theme');
    $owned->execute(['uid' => $uid, 'theme' => $themeId]);
    if ($owned->fetchColumn()) { $pdo->rollBack(); jsonError('You already own this theme.', 409); }
    if ((int)$wallet['level'] < $item['level'] && !hasDevUnlocksActive($pdo, $uid)) { $pdo->rollBack(); jsonError('Reach level '.$item['level'].' to unlock this theme.', 403); }
    if ((int)$wallet['gold'] < $item['gold'] || (int)$wallet['platinum_coins'] < $item['platinum']) { $pdo->rollBack(); jsonError('You do not have enough coins for this theme.', 400); }
    $pdo->prepare('UPDATE player_profiles SET gold=gold-:gold WHERE user_id=:uid')->execute(['gold'=>$item['gold'],'uid'=>$uid]);
    $pdo->prepare('UPDATE users SET platinum_coins=platinum_coins-:platinum WHERE id=:uid')->execute(['platinum'=>$item['platinum'],'uid'=>$uid]);
    $pdo->prepare('INSERT INTO user_unlocked_themes(user_id,theme_id) VALUES(:uid,:theme)')->execute(['uid'=>$uid,'theme'=>$themeId]);
    $balances=$pdo->prepare('SELECT p.gold,u.platinum_coins FROM player_profiles p JOIN users u ON u.id=p.user_id WHERE p.user_id=:uid'); $balances->execute(['uid'=>$uid]);
    $themes=$pdo->prepare('SELECT theme_id FROM user_unlocked_themes WHERE user_id=:uid ORDER BY theme_id'); $themes->execute(['uid'=>$uid]);
    $result=$balances->fetch(); $unlocked=array_column($themes->fetchAll(),'theme_id'); $pdo->commit();
    jsonSuccess(['gold'=>(int)$result['gold'],'platinum_coins'=>(int)$result['platinum_coins'],'unlocked_themes'=>$unlocked]);
} catch (Throwable $error) { if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack(); error_log('Theme purchase failed: '.$error->getMessage()); jsonError('Unable to buy this theme.',500); }
