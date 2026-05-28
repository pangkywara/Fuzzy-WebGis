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

$id = (int) $input['id'];
$latitude = isset($input['latitude']) ? filter_var($input['latitude'], FILTER_VALIDATE_FLOAT) : null;
$longitude = isset($input['longitude']) ? filter_var($input['longitude'], FILTER_VALIDATE_FLOAT) : null;
$radius = isset($input['radius']) ? filter_var($input['radius'], FILTER_VALIDATE_INT) : null;

try {
    $updates = [];
    $params = [':id' => $id];

    if ($latitude !== null && $latitude !== false) {
        $updates[] = 'latitude = :latitude';
        $params[':latitude'] = $latitude;
    }
    if ($longitude !== null && $longitude !== false) {
        $updates[] = 'longitude = :longitude';
        $params[':longitude'] = $longitude;
    }
    if ($radius !== null && $radius !== false) {
        $updates[] = 'radius = :radius';
        $params[':radius'] = $radius;
    }

    if (empty($updates)) {
        echo json_encode(['success' => true, 'message' => 'No changes provided']);
        exit;
    }

    $sql = 'UPDATE locations SET ' . implode(', ', $updates) . ' WHERE id = :id';
    $stmt = $pdo->prepare($sql);
    
    foreach ($params as $key => $val) {
        $type = is_int($val) ? PDO::PARAM_INT : PDO::PARAM_STR;
        $stmt->bindValue($key, $val, $type);
    }

    $stmt->execute();

    echo json_encode([
        'success' => true, 
        'id' => $id, 
        'latitude' => $latitude, 
        'longitude' => $longitude, 
        'radius' => $radius
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Update failed: ' . $e->getMessage()]);
}
