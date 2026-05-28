<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: PUT, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'PUT') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

require_once __DIR__ . '/../db.php';

$input = json_decode(file_get_contents('php://input'), true);

if (!$input || !isset($input['id'])) {
    http_response_code(400);
    echo json_encode(['error' => 'Missing ID']);
    exit;
}

$id        = (int) $input['id'];
$updates   = [];
$params    = [':id' => $id];

if (isset($input['latitude'])) {
    $v = filter_var($input['latitude'], FILTER_VALIDATE_FLOAT);
    if ($v !== false) { $updates[] = 'latitude = :latitude'; $params[':latitude'] = $v; }
}
if (isset($input['longitude'])) {
    $v = filter_var($input['longitude'], FILTER_VALIDATE_FLOAT);
    if ($v !== false) { $updates[] = 'longitude = :longitude'; $params[':longitude'] = $v; }
}
if (isset($input['head_name'])) {
    $v = htmlspecialchars(trim($input['head_name']), ENT_QUOTES, 'UTF-8');
    if ($v !== '') { $updates[] = 'head_name = :head_name'; $params[':head_name'] = $v; }
}
if (isset($input['family_count'])) {
    $v = filter_var($input['family_count'], FILTER_VALIDATE_INT);
    if ($v !== false && $v >= 1) { $updates[] = 'family_count = :family_count'; $params[':family_count'] = $v; }
}
if (isset($input['poverty_level'])) {
    $v = htmlspecialchars(trim($input['poverty_level']), ENT_QUOTES, 'UTF-8');
    if (in_array($v, ['Extreme', 'Miskin', 'Rentan'])) { $updates[] = 'poverty_level = :poverty_level'; $params[':poverty_level'] = $v; }
}
if (isset($input['notes'])) {
    $v = htmlspecialchars(trim($input['notes']), ENT_QUOTES, 'UTF-8');
    $updates[] = 'notes = :notes';
    $params[':notes'] = $v;
}
if (isset($input['penghasilan'])) {
    $v = filter_var($input['penghasilan'], FILTER_VALIDATE_INT);
    if ($v !== false && $v >= 0) { $updates[] = 'penghasilan = :penghasilan'; $params[':penghasilan'] = $v; }
}
if (isset($input['kondisi_rumah'])) {
    $v = filter_var($input['kondisi_rumah'], FILTER_VALIDATE_INT);
    if ($v !== false) { $v = max(1, min(10, $v)); $updates[] = 'kondisi_rumah = :kondisi_rumah'; $params[':kondisi_rumah'] = $v; }
}
if (isset($input['kepemilikan_aset'])) {
    $v = filter_var($input['kepemilikan_aset'], FILTER_VALIDATE_INT);
    if ($v !== false) { $v = max(1, min(10, $v)); $updates[] = 'kepemilikan_aset = :kepemilikan_aset'; $params[':kepemilikan_aset'] = $v; }
}

if (empty($updates)) {
    echo json_encode(['success' => true, 'message' => 'No changes provided']);
    exit;
}

try {
    $sql  = 'UPDATE poor_households SET ' . implode(', ', $updates) . ' WHERE id = :id';
    $stmt = $pdo->prepare($sql);

    foreach ($params as $key => $val) {
        $type = is_int($val) ? PDO::PARAM_INT : PDO::PARAM_STR;
        $stmt->bindValue($key, $val, $type);
    }

    $stmt->execute();

    echo json_encode(['success' => true, 'id' => $id]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Update failed: ' . $e->getMessage()]);
}
