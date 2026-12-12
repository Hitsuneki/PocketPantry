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
$quantity = cleanInt(is_array($body) ? ($body['quantity'] ?? 1) : null, 1, 100);
$recipeId = cleanString(is_array($body) ? ($body['recipeId'] ?? '') : '', 64);
$comboWithCoffee = !empty($body['comboWithCoffee']);
if ($quantity === null || $recipeId === '' || !isset(GAME_RECIPES[$recipeId])) jsonError('Invalid sale request.', 400);

try {
    $pdo = db();
    $pdo->beginTransaction();
    $uid = (int)$_SESSION['user_id'];
    $counter = $pdo->prepare('SELECT COUNT(*) AS total FROM cafe_tiles WHERE user_id = :uid AND object_type = \'counter\'');
    $counter->execute(['uid' => $uid]);
    if ((int)$counter->fetch()['total'] < 1) {
        $pdo->rollBack();
        jsonError('Missing Counter — checkout disabled.', 403);
    }

    $stock = $pdo->prepare('SELECT stock_qty FROM cafe_shelf_stock WHERE user_id = :uid AND recipe_id = :rid');
    $stock->execute(['uid' => $uid, 'rid' => $recipeId]);
    $row = $stock->fetch();
    if (!$row || (int)$row['stock_qty'] < $quantity) {
        $pdo->rollBack();
        jsonError('Not enough shelf stock.', 409);
    }
    $catalog = GAME_RECIPES[$recipeId];
    $baseGold = $quantity * (int)$catalog['unit_price'];
    $gold = $comboWithCoffee ? (int)round($baseGold * 1.2) : $baseGold;
    $xp = $quantity * (int)($catalog['xp_per_unit'] ?? 2);
    $rep = $quantity * (int)($catalog['rep_per_unit'] ?? 1);

    $pdo->prepare('UPDATE cafe_shelf_stock SET stock_qty = stock_qty - :qty WHERE user_id = :uid AND recipe_id = :rid')
        ->execute(['qty' => $quantity, 'uid' => $uid, 'rid' => $recipeId]);
    $profile = $pdo->prepare('UPDATE player_profiles SET gold = gold + :gold, xp = xp + :xp, reputation = reputation + :rep WHERE user_id = :uid');
    $profile->execute(['gold' => $gold, 'xp' => $xp, 'rep' => $rep, 'uid' => $uid]);
    $pdo->commit();
    jsonSuccess(['goldEarned' => $gold, 'quantitySold' => $quantity, 'comboBonusApplied' => $comboWithCoffee]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    jsonError('Unable to complete sale.', 500);
}
