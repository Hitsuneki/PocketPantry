<?php
declare(strict_types=1);
require_once __DIR__ . '/../../middleware/cors.php';
require_once __DIR__ . '/../../middleware/auth_guard.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/auth_helper.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') jsonError('Method not allowed.',405);
$body=json_decode((string)file_get_contents('php://input'),true);
$action=is_array($body)?(string)($body['action']??''):'';
$allowed=['add_gold','add_platinum','add_level','unlock_all_themes','unlock_all_appliances','instant_grow'];
if(!in_array($action,$allowed,true)) jsonError('Unknown developer action.',400);
try {
  $pdo=db(); $uid=(int)$_SESSION['user_id']; $pdo->beginTransaction();
  $access=getUserAccessFlags($pdo,$uid,true);
  if(!$access['is_dev']){$pdo->rollBack();jsonError('Admin or developer access required.',403);}
  $amount=filter_var($body['amount']??1,FILTER_VALIDATE_INT); if($amount===false) $amount=1; $amount=max(1,min(100000000,$amount));
  if($action==='add_gold') $pdo->prepare('UPDATE player_profiles SET gold=gold+:n WHERE user_id=:uid')->execute(['n'=>$amount,'uid'=>$uid]);
  elseif($action==='add_platinum') $pdo->prepare('UPDATE users SET platinum_coins=platinum_coins+:n WHERE id=:uid')->execute(['n'=>$amount,'uid'=>$uid]);
  elseif($action==='add_level') {
    $lvl=$pdo->prepare('SELECT level FROM player_profiles WHERE user_id=:uid FOR UPDATE');$lvl->execute(['uid'=>$uid]);$old=(int)$lvl->fetchColumn();$next=min(100,$old+min($amount,100));$reward=0;
    for($i=$old+1;$i<=$next;$i++)$reward+=in_array($i,[5,10,15,20],true)?10:5;
    $pdo->prepare('UPDATE player_profiles SET level=:level,xp=0 WHERE user_id=:uid')->execute(['level'=>$next,'uid'=>$uid]);
    if($reward>0)$pdo->prepare('UPDATE users SET platinum_coins=platinum_coins+:reward WHERE id=:uid')->execute(['reward'=>$reward,'uid'=>$uid]);
  }
  elseif($action==='unlock_all_themes') { foreach(['cozy_cartoon','pastel','oriental','japanese','medieval','fantasy','whimsical','celestial'] as $theme) $pdo->prepare('INSERT IGNORE INTO user_unlocked_themes(user_id,theme_id) VALUES(:uid,:theme)')->execute(['uid'=>$uid,'theme'=>$theme]); }
  elseif($action==='unlock_all_appliances') $pdo->prepare('UPDATE users SET dev_unlocks_active=1 WHERE id=:uid')->execute(['uid'=>$uid]);
  elseif($action==='instant_grow') {
    $pdo->prepare("UPDATE garden_tiles SET harvest_at=NOW() WHERE user_id=:uid AND soil_state='planted'")->execute(['uid'=>$uid]);
    $pdo->prepare("UPDATE garden_plots SET harvest_at=NOW(), status='ready' WHERE user_id=:uid AND status='growing'")->execute(['uid'=>$uid]);
  }
  $profile=$pdo->prepare('SELECT p.level,p.gold,u.platinum_coins,u.dev_unlocks_active FROM player_profiles p JOIN users u ON u.id=p.user_id WHERE p.user_id=:uid'); $profile->execute(['uid'=>$uid]); $data=$profile->fetch();
  $updatedAccess=getUserAccessFlags($pdo,$uid);
  $data['dev_unlocks_active']=$updatedAccess['dev_unlocks_active']?1:0;
  $themes=$pdo->prepare('SELECT theme_id FROM user_unlocked_themes WHERE user_id=:uid');$themes->execute(['uid'=>$uid]);$data['unlocked_themes']=array_column($themes->fetchAll(),'theme_id');
  $pdo->commit(); jsonSuccess($data);
} catch(Throwable $error){if(isset($pdo)&&$pdo->inTransaction())$pdo->rollBack();error_log('Developer cheat failed: '.$error->getMessage());jsonError('Unable to apply developer action.',500);}
