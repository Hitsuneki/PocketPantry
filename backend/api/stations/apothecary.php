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
$mode = cleanString(is_array($body) ? ($body['mode'] ?? 'cauldron') : 'cauldron', 24);

$maxSlots = $mode === 'runes' ? 4 : 6;
if (count($inputs) < 2 || count($inputs) > $maxSlots) {
    jsonError('Invalid slot count for alchemy synthesis.', 400);
}

$sortedInputs = $inputs;
sort($sortedInputs);

$matched = null;
$unlockType = 'apothecary_combo';
$unlockCode = '';
$bonusGold = 0;
$bonusRep = 2;

if ($mode === 'runes') {
    if (count($inputs) !== 4) jsonError('Rune Altar inscription requires 4 rune slots.', 400);
    foreach (GAME_RUNE_FORMULAS as $formula) {
        $expected = $formula['inputs'];
        sort($expected);
        if ($expected === $sortedInputs) {
            $matched = $formula;
            $unlockType = 'rune_altar';
            $unlockCode = $formula['output_id'];
            $bonusGold = (int)$formula['bonus_gold'];
            $bonusRep = (int)$formula['bonus_rep'];
            break;
        }
    }
} else {
    foreach (GAME_CAULDRON_FORMULAS as $formula) {
        $expected = $formula['inputs'];
        sort($expected);
        if ($expected === $sortedInputs) {
            $matched = $formula;
            $unlockType = 'apothecary_combo';
            $unlockCode = $formula['id'];
            $bonusRep = 6;
            break;
        }
    }
    if (!$matched) {
        foreach (GAME_RECIPES as $candidate) {
            if (($candidate['wing'] ?? '') !== 'cauldron') continue;
            $expanded = [];
            foreach ($candidate['ingredients'] as $ingId => $qty) {
                for ($i = 0; $i < $qty; $i++) $expanded[] = $ingId;
            }
            sort($expanded);
            if ($expanded === $sortedInputs) {
                $matched = $candidate;
                $unlockType = 'first_discovery';
                $unlockCode = $candidate['id'];
                $bonusGold = (int)($candidate['first_discovery_gold'] ?? 35);
                $bonusRep = (int)($candidate['first_discovery_rep'] ?? 8);
                break;
            }
        }
    }
}

try {
    $pdo = db();
    $pdo->beginTransaction();
    $uid = (int)$_SESSION['user_id'];

    if (!$matched) {
        $xp = 4 + count($inputs);
        $pdo->prepare('UPDATE player_profiles SET xp = xp + :xp, reputation = reputation + 1 WHERE user_id = :uid')
            ->execute(['xp' => $xp, 'uid' => $uid]);
        $pdo->commit();
        jsonSuccess(['type' => 'fizz', 'xpEarned' => $xp, 'repEarned' => 1]);
    }

    $check = $pdo->prepare('SELECT id FROM player_unlocks WHERE user_id = :uid AND code_id = :code LIMIT 1');
    $check->execute(['uid' => $uid, 'code' => $unlockCode]);
    $alreadyUnlocked = (bool)$check->fetch();

    if (!$alreadyUnlocked) {
        $pdo->prepare(
            'INSERT INTO player_unlocks (user_id, unlock_type, code_id, formula_json) VALUES (:uid, :type, :code, :json)'
        )->execute([
            'uid' => $uid,
            'type' => $unlockType,
            'code' => $unlockCode,
            'json' => json_encode(['inputs' => $sortedInputs, 'mode' => $mode]),
        ]);
        $pdo->prepare('UPDATE player_profiles SET gold = gold + :gold, xp = xp + 18, reputation = reputation + :rep WHERE user_id = :uid')
            ->execute(['gold' => $bonusGold, 'rep' => $bonusRep, 'uid' => $uid]);
    } else {
        $pdo->prepare('UPDATE player_profiles SET xp = xp + 8, reputation = reputation + 2 WHERE user_id = :uid')
            ->execute(['uid' => $uid]);
    }

    $pdo->commit();
    jsonSuccess([
        'type' => $mode === 'runes' ? 'rune' : 'cauldron',
        'codeId' => $unlockCode,
        'isFirstDiscovery' => !$alreadyUnlocked,
        'bonusGold' => !$alreadyUnlocked ? $bonusGold : 0,
        'bonusRep' => !$alreadyUnlocked ? $bonusRep : 2,
    ]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    jsonError('Unable to complete alchemy craft.', 500);
}
