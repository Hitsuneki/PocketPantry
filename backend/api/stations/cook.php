<?php
declare(strict_types=1);
require_once __DIR__ . '/../../middleware/cors.php';
require_once __DIR__ . '/../../middleware/auth_guard.php';
require_once __DIR__ . '/../../config/database.php';
require_once __DIR__ . '/../../helpers/response.php';
require_once __DIR__ . '/../../helpers/validator.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') jsonError('Method not allowed.', 405);
$body = json_decode((string)file_get_contents('php://input'), true);
$ingredients = is_array($body) ? ($body['ingredients'] ?? []) : [];
if (!is_array($ingredients) || count($ingredients) < 2 || count($ingredients) > 4) jsonError('Choose 2–4 ingredients.', 400);
$recipes = [
    ['honeyberry_tart',['honeyberry','golden_wheat','butter_pat']],
    ['moonglow_latte',['roasted_beans','oat_milk','starlight_mint']],
    ['cinnamon_mug_cake',['golden_wheat','cinnamon_sugar','butter_pat']],
];
$sorted = $ingredients;
sort($sorted);
$match = null;
foreach ($recipes as $recipe) {
    $recipeIngredients = $recipe[1];
    sort($recipeIngredients);
    if ($sorted === $recipeIngredients) { $match = $recipe[0]; break; }
}
try {
    $pdo = db();
    $pdo->beginTransaction();
    $uid = (int)$_SESSION['user_id'];
    foreach (array_count_values($ingredients) as $itemId => $qty) {
        $check = $pdo->prepare('SELECT quantity FROM inventory_items WHERE user_id = :uid AND item_id = :item');
        $check->execute(['uid' => $uid, 'item' => $itemId]);
        $row = $check->fetch();
        if (!$row || (int)$row['quantity'] < $qty) jsonError('Not enough ingredients.', 409);
        $pdo->prepare('UPDATE inventory_items SET quantity = quantity - :qty WHERE user_id = :uid AND item_id = :item')
            ->execute(['qty' => $qty, 'uid' => $uid, 'item' => $itemId]);
    }
    if ($match) {
        $pdo->prepare('INSERT IGNORE INTO player_unlocks (user_id, unlock_type, unlock_id) VALUES (:uid, \'recipe\', :rid)')
            ->execute(['uid' => $uid, 'rid' => $match]);
    }
    $pdo->commit();
    jsonSuccess(['recipeId' => $match, 'discovered' => $match !== null]);
} catch (Throwable $error) {
    if (isset($pdo) && $pdo->inTransaction()) $pdo->rollBack();
    jsonError('Unable to cook.', 500);
}
