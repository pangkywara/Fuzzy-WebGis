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
$length = filter_var($input['length'] ?? null, FILTER_VALIDATE_FLOAT);
$coordinates = $input['coordinates'] ?? [];

$valid_statuses = ['National Road', 'Provincial Road', 'Regency Road'];

if (!$name || !in_array($status, $valid_statuses) || $length === false || empty($coordinates)) {
    http_response_code(400);
    echo json_encode([
        'error' => 'Invalid input data',
        'details' => compact('name', 'status', 'length', 'coordinates')
    ]);
    exit;
}

$coordinates_json = json_encode($coordinates);

try {
    $stmt = $pdo->prepare('INSERT INTO roads (name, status, length, coordinates) VALUES (?, ?, ?, ?)');
    $stmt->execute([$name, $status, $length, $coordinates_json]);
    
    $id = $pdo->lastInsertId();
    
    echo json_encode([
        'status' => 'success',
        'message' => 'Road saved successfully',
        'data' => [
            'id' => $id,
            'name' => $name,
            'status' => $status,
            'length' => $length,
            'coordinates' => $coordinates
        ]
    ]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Database error', 'message' => $e->getMessage()]);
}
