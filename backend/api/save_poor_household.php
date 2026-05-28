<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

require_once __DIR__ . '/../db.php';

$input = json_decode(file_get_contents('php://input'), true);

if (!$input) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid JSON payload']);
    exit;
}

$head_name        = htmlspecialchars(trim($input['head_name'] ?? ''), ENT_QUOTES, 'UTF-8');
$family_count     = filter_var($input['family_count'] ?? 1, FILTER_VALIDATE_INT);
$poverty_level    = htmlspecialchars(trim($input['poverty_level'] ?? 'Miskin'), ENT_QUOTES, 'UTF-8');
$latitude         = filter_var($input['latitude'] ?? null, FILTER_VALIDATE_FLOAT);
$longitude        = filter_var($input['longitude'] ?? null, FILTER_VALIDATE_FLOAT);
$notes            = htmlspecialchars(trim($input['notes'] ?? ''), ENT_QUOTES, 'UTF-8');
$penghasilan      = filter_var($input['penghasilan'] ?? 1500000, FILTER_VALIDATE_INT);
$kondisi_rumah    = filter_var($input['kondisi_rumah'] ?? 5, FILTER_VALIDATE_INT);
$kepemilikan_aset = filter_var($input['kepemilikan_aset'] ?? 5, FILTER_VALIDATE_INT);

if (empty($head_name) || $latitude === false || $longitude === false) {
    http_response_code(400);
    echo json_encode(['error' => 'head_name, latitude, and longitude are required']);
    exit;
}

$allowed_levels = ['Extreme', 'Miskin', 'Rentan'];
if (!in_array($poverty_level, $allowed_levels)) {
    $poverty_level = 'Miskin';
}

if ($family_count === false || $family_count < 1)     $family_count = 1;
if ($penghasilan === false || $penghasilan < 0)        $penghasilan = 1500000;
if ($kondisi_rumah === false)                          $kondisi_rumah = 5;
if ($kepemilikan_aset === false)                       $kepemilikan_aset = 5;
$kondisi_rumah    = max(1, min(10, (int) $kondisi_rumah));
$kepemilikan_aset = max(1, min(10, (int) $kepemilikan_aset));

try {
    $stmt = $pdo->prepare(
        'INSERT INTO poor_households (head_name, family_count, poverty_level, latitude, longitude, notes, penghasilan, kondisi_rumah, kepemilikan_aset) VALUES (:head_name, :family_count, :poverty_level, :latitude, :longitude, :notes, :penghasilan, :kondisi_rumah, :kepemilikan_aset)'
    );
    $stmt->execute([
        ':head_name'        => $head_name,
        ':family_count'     => $family_count,
        ':poverty_level'    => $poverty_level,
        ':latitude'         => $latitude,
        ':longitude'        => $longitude,
        ':notes'            => $notes,
        ':penghasilan'      => $penghasilan,
        ':kondisi_rumah'    => $kondisi_rumah,
        ':kepemilikan_aset' => $kepemilikan_aset,
    ]);

    $newId = $pdo->lastInsertId();

    http_response_code(201);
    echo json_encode([
        'success'   => true,
        'household' => [
            'id'               => (int) $newId,
            'head_name'        => $head_name,
            'family_count'     => (int) $family_count,
            'poverty_level'    => $poverty_level,
            'latitude'         => (float) $latitude,
            'longitude'        => (float) $longitude,
            'notes'            => $notes,
            'penghasilan'      => (int) $penghasilan,
            'kondisi_rumah'    => (int) $kondisi_rumah,
            'kepemilikan_aset' => (int) $kepemilikan_aset,
        ]
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to save poor household: ' . $e->getMessage()]);
}
