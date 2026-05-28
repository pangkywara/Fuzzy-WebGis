<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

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

$name = htmlspecialchars(trim($input['name'] ?? ''), ENT_QUOTES, 'UTF-8');
$status = trim($input['status'] ?? '');
$area = filter_var($input['area'] ?? null, FILTER_VALIDATE_FLOAT);
$coordinates = $input['coordinates'] ?? [];

$valid_statuses = ['SHM', 'HGB', 'HGU', 'HP'];

if (!$name || !in_array($status, $valid_statuses) || $area === false || empty($coordinates)) {
    http_response_code(400);
    echo json_encode([
        'error' => 'Invalid input data',
        'details' => compact('name', 'status', 'area', 'coordinates')
    ]);
    exit;
}

$coordinates_json = json_encode($coordinates);

try {
    $stmt = $pdo->prepare('INSERT INTO lands (name, status, area, coordinates) VALUES (?, ?, ?, ?)');
    $stmt->execute([$name, $status, $area, $coordinates_json]);
    
    $id = $pdo->lastInsertId();
    
    echo json_encode([
        'status' => 'success',
        'message' => 'Land saved successfully',
        'data' => [
            'id' => $id,
            'name' => $name,
            'status' => $status,
            'area' => $area,
            'coordinates' => $coordinates
        ]
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error', 'message' => $e->getMessage()]);
}
