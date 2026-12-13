<?php
declare(strict_types=1);
require_once __DIR__ . '/../../middleware/cors.php';
require_once __DIR__ . '/../../middleware/auth_guard.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') jsonError('Method not allowed.',405);
$body=json_decode((string)file_get_contents('php://input'),true); $setId=is_array($body)?(string)($body['set_id']??''):'';
if(!in_array($setId,['daily','missions','rewards','rank'],true)) jsonError('Invalid notice-board set.',400);
try { $pdo=db();$pdo->beginTransaction();$uid=(int)$_SESSION['user_id'];
  $ins=$pdo->prepare('INSERT IGNORE INTO user_task_board_bonuses(user_id,set_id) VALUES(:uid,:set)');$ins->execute(['uid'=>$uid,'set'=>$setId]);
  if($ins->rowCount()!==1){$pdo->rollBack();jsonError('This notice-board bonus has already been claimed.',409);}
  $pdo->prepare('UPDATE player_profiles SET gold=gold+250 WHERE user_id=:uid')->execute(['uid'=>$uid]);
  $pdo->prepare('UPDATE users SET platinum_coins=platinum_coins+5 WHERE id=:uid')->execute(['uid'=>$uid]);
  $q=$pdo->prepare('SELECT p.gold,u.platinum_coins FROM player_profiles p JOIN users u ON u.id=p.user_id WHERE p.user_id=:uid');$q->execute(['uid'=>$uid]);$wallet=$q->fetch();$pdo->commit();jsonSuccess($wallet);
} catch(Throwable $error){if(isset($pdo)&&$pdo->inTransaction())$pdo->rollBack();error_log('Board bonus claim failed: '.$error->getMessage());jsonError('Unable to claim board bonus.',500);}
