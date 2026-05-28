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

// Sanitize input
$name = htmlspecialchars(trim($input['name'] ?? ''), ENT_QUOTES, 'UTF-8');
$latitude = filter_var($input['latitude'] ?? null, FILTER_VALIDATE_FLOAT);
$longitude = filter_var($input['longitude'] ?? null, FILTER_VALIDATE_FLOAT);
$open_hour = htmlspecialchars(trim($input['open_hour'] ?? ''), ENT_QUOTES, 'UTF-8');
$radius = filter_var($input['radius'] ?? 0, FILTER_VALIDATE_INT);

// Validate required fields
if (empty($name) || $latitude === false || $longitude === false) {
    http_response_code(400);
    echo json_encode(['error' => 'Name, latitude, and longitude are required']);
    exit;
}

try {
    // Auto-calculate the sequential number
    $countStmt = $pdo->query('SELECT COALESCE(MAX(no), 0) + 1 AS next_no FROM locations');
    $nextNo = (int) $countStmt->fetch()['next_no'];

    $stmt = $pdo->prepare('INSERT INTO locations (name, no, latitude, longitude, status, radius) VALUES (:name, :no, :latitude, :longitude, :status, :radius)');
    $stmt->execute([
        ':name' => $name,
        ':no' => $nextNo,
        ':latitude' => $latitude,
        ':longitude' => $longitude,
        ':status' => $open_hour,
        ':radius' => $radius,
    ]);

    $newId = $pdo->lastInsertId();

    http_response_code(201);
    echo json_encode([
        'success' => true,
        'location' => [
            'id' => (int) $newId,
            'name' => $name,
            'no' => $nextNo,
            'latitude' => (float) $latitude,
            'longitude' => (float) $longitude,
            'status' => $open_hour,
            'radius' => (int) $radius,
        ]
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to save location: ' . $e->getMessage()]);
}
