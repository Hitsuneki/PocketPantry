<?php
declare(strict_types=1);
require_once __DIR__ . '/../../middleware/cors.php';
require_once __DIR__ . '/../../middleware/auth_guard.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../config/game_catalog.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/validator.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') jsonError('Method not allowed.', 405);
$body = json_decode((string)file_get_contents('php://input'), true);
$inputs = is_array($body['inputs'] ?? null) ? array_values(array_filter(array_map('strval', $body['inputs']))) : [];
$recipeId = cleanString(is_array($body) ? ($body['recipeId'] ?? '') : '', 64);

if (count($inputs) < 2 || count($inputs) > 4) {
    jsonError('Select 2 to 4 ingredients.', 400);
}

$sortedInputs = $inputs;
sort($sortedInputs);

$matchedRecipe = null;
if ($recipeId !== '' && isset(GAME_RECIPES[$recipeId])) {
    $matchedRecipe = GAME_RECIPES[$recipeId];
} else {
    foreach (GAME_RECIPES as $candidate) {
        $expanded = [];
        foreach ($candidate['ingredients'] as $ingId => $qty) {
            for ($i = 0; $i < $qty; $i++) $expanded[] = $ingId;
        }
        sort($expanded);
        if ($expanded === $sortedInputs) {
            $matchedRecipe = $candidate;
            break;
        }
    }
}

try {
    $pdo = db();
    $pdo->beginTransaction();
    $uid = (int)$_SESSION['user_id'];
    $gate=$pdo->prepare('SELECT p.level,u.is_dev,u.dev_unlocks_active FROM player_profiles p JOIN users u ON u.id=p.user_id WHERE p.user_id=:uid'); $gate->execute(['uid'=>$uid]); $gateRow=$gate->fetch();
    if ((int)($gateRow['level']??0)<5 && !((int)($gateRow['is_dev']??0)===1 && (int)($gateRow['dev_unlocks_active']??0)===1)) { $pdo->rollBack(); jsonError('Cook station unlocks at level 5.',403); }

    if (!$matchedRecipe) {
        $xp = 3 + count($inputs);
        $pdo->prepare('UPDATE player_profiles SET xp = xp + :xp WHERE user_id = :uid')
            ->execute(['xp' => $xp, 'uid' => $uid]);
        $pdo->commit();
        jsonSuccess(['type' => 'stew', 'xpEarned' => $xp]);
    }

    $rid = $matchedRecipe['id'];
    $check = $pdo->prepare(
        'SELECT id FROM player_unlocks WHERE user_id = :uid AND code_id = :rid AND unlock_type IN (\'recipe\', \'first_discovery\') LIMIT 1'
    );
    $check->execute(['uid' => $uid, 'rid' => $rid]);
    $alreadyDiscovered = (bool)$check->fetch();

    if (!$alreadyDiscovered) {
        $bonusGold = (int)($matchedRecipe['first_discovery_gold'] ?? 25);
        $bonusRep = (int)($matchedRecipe['first_discovery_rep'] ?? 6);
        $pdo->prepare(
            'INSERT INTO player_unlocks (user_id, unlock_type, code_id, formula_json) VALUES (:uid, \'first_discovery\', :code, :json)'
        )->execute([
            'uid' => $uid,
            'code' => $rid,
            'json' => json_encode(['inputs' => $sortedInputs, 'wing' => $matchedRecipe['wing']]),
        ]);
        $pdo->prepare('UPDATE player_profiles SET gold = gold + :gold, reputation = reputation + :rep WHERE user_id = :uid')
            ->execute(['gold' => $bonusGold, 'rep' => $bonusRep, 'uid' => $uid]);
        $coinDiscovery=$pdo->prepare('INSERT IGNORE INTO user_progression_discoveries(user_id,discovery_id) VALUES(:uid,:discovery)');
        $coinDiscovery->execute(['uid'=>$uid,'discovery'=>$rid]);
        $platinumEarned=$coinDiscovery->rowCount()===1?2:0;
        if($platinumEarned) $pdo->prepare('UPDATE users SET platinum_coins=platinum_coins+:coins WHERE id=:uid')->execute(['coins'=>$platinumEarned,'uid'=>$uid]);
        $pdo->commit();
        jsonSuccess([
            'type' => 'first_discovery',
            'recipeId' => $rid,
            'bonusGold' => $bonusGold,
            'bonusRep' => $bonusRep,
            'platinumCoinsEarned' => $platinumEarned,
        ]);
    }

    $sampleGold = max(1, (int)round(((int)$matchedRecipe['unit_price']) / 2));
    $sampleXp = max(1, (int)round(((int)$matchedRecipe['xp_per_unit']) / 2));
    $pdo->prepare('UPDATE player_profiles SET gold = gold + :gold, xp = xp + :xp WHERE user_id = :uid')
        ->execute(['gold' => $sampleGold, 'xp' => $sampleXp, 'uid' => $uid]);
    $pdo->commit();
    jsonSuccess([
        'type' => 'sample',
        'recipeId' => $rid,
        'goldEarned' => $sampleGold,
        'xpEarned' => $sampleXp,
    ]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    jsonError('Unable to complete station cook.', 500);
}
