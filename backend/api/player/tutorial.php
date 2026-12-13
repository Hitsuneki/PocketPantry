<?php
declare(strict_types=1);
require_once __DIR__ . '/../../middleware/cors.php';
require_once __DIR__ . '/../../middleware/auth_guard.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/validator.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    jsonError('Method not allowed.', 405);
}

$body = json_decode((string)file_get_contents('php://input'), true);
if (!is_array($body)) {
    jsonError('Invalid JSON body.', 400);
}

$action = cleanString($body['action'] ?? '', 32);
$step = cleanString($body['step'] ?? '', 64);

$validActions = ['advance', 'skip_step', 'complete', 'skip_all', 'restart'];
if (!in_array($action, $validActions, true)) {
    jsonError('Invalid tutorial action.', 400);
}

$validSteps = [
    'welcome_macro',
    'hud_overview',
    'nav_garden',
    'garden_plant_water',
    'garden_harvest',
    'open_index',
    'nav_bake',
    'bake_craft',
    'visit_cook',
    'nav_cauldron',
    'visit_runes',
    'nav_cafe',
    'cafe_counter_appliances',
    'cafe_customize',
    'pantry_mail_finish',
    'done',
    'skipped',
];

if (in_array($action, ['advance', 'skip_step'], true)) {
    if ($step === '' || !in_array($step, $validSteps, true)) {
        jsonError('Invalid tutorial step.', 400);
    }
}

const TUTORIAL_BONUS_GOLD = 150;

try {
    $uid = (int)$_SESSION['user_id'];
    $pdo = db();
    $pdo->beginTransaction();

    $userStmt = $pdo->prepare(
        'SELECT tutorial_completed, tutorial_skipped, tutorial_step, tutorial_bonus_claimed FROM users WHERE id = :uid LIMIT 1 FOR UPDATE'
    );
    $userStmt->execute(['uid' => $uid]);
    $userRow = $userStmt->fetch();
    if (!$userRow) {
        $pdo->rollBack();
        jsonError('User account not found.', 404);
    }

    $wasCompleted = (bool)(int)$userRow['tutorial_completed'];
    $wasSkipped = (bool)(int)$userRow['tutorial_skipped'];
    $currentStep = (string)($userRow['tutorial_step'] ?: 'welcome_macro');
    $bonusClaimed = (bool)(int)($userRow['tutorial_bonus_claimed'] ?? 1);
    $bonusAwarded = false;

    if ($action === 'restart') {
        $pdo->prepare(
            "UPDATE users SET tutorial_completed = 0, tutorial_skipped = 0, tutorial_step = 'welcome_macro' WHERE id = :uid"
        )->execute(['uid' => $uid]);
        $wasCompleted = false;
        $wasSkipped = false;
        $currentStep = 'welcome_macro';
    } elseif ($action === 'advance' || $action === 'skip_step') {
        if (!$wasCompleted) {
            $update = $pdo->prepare(
                'UPDATE users SET tutorial_step = :step WHERE id = :uid AND tutorial_completed = 0'
            );
            $update->execute(['step' => $step, 'uid' => $uid]);
            $currentStep = $step;
        }
    } elseif ($action === 'complete') {
        if (!$wasCompleted) {
            $pdo->prepare(
                "UPDATE users SET tutorial_completed = 1, tutorial_skipped = 0, tutorial_step = 'done', tutorial_bonus_claimed = 1 WHERE id = :uid AND tutorial_completed = 0"
            )->execute(['uid' => $uid]);

            if (!$bonusClaimed) {
                $pdo->prepare(
                    'UPDATE player_profiles SET gold = gold + :bonus WHERE user_id = :uid'
                )->execute(['bonus' => TUTORIAL_BONUS_GOLD, 'uid' => $uid]);
                $bonusAwarded = true;
            }

            $wasCompleted = true;
            $wasSkipped = false;
            $currentStep = 'done';
        }
    } elseif ($action === 'skip_all') {
        if (!$wasCompleted) {
            $pdo->prepare(
                "UPDATE users SET tutorial_completed = 1, tutorial_skipped = 1, tutorial_step = 'skipped', tutorial_bonus_claimed = 1 WHERE id = :uid AND tutorial_completed = 0"
            )->execute(['uid' => $uid]);

            if (!$bonusClaimed) {
                $pdo->prepare(
                    'UPDATE player_profiles SET gold = gold + :bonus WHERE user_id = :uid'
                )->execute(['bonus' => TUTORIAL_BONUS_GOLD, 'uid' => $uid]);
                $bonusAwarded = true;
            }

            $wasCompleted = true;
            $wasSkipped = true;
            $currentStep = 'skipped';
        }
    }

    $goldStmt = $pdo->prepare('SELECT gold FROM player_profiles WHERE user_id = :uid LIMIT 1');
    $goldStmt->execute(['uid' => $uid]);
    $gold = (int)($goldStmt->fetchColumn() ?: 0);

    $pdo->commit();

    jsonSuccess([
        'tutorial_completed' => $wasCompleted,
        'tutorial_skipped' => $wasSkipped,
        'tutorial_step' => $currentStep,
        'gold' => $gold,
        'bonus_awarded' => $bonusAwarded,
        'bonus_gold' => $bonusAwarded ? TUTORIAL_BONUS_GOLD : 0,
    ]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    error_log('Tutorial persistence failed: ' . $error->getMessage());
    jsonError('Unable to update tutorial progress.', 500);
}
