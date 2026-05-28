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

if (!$input) {
    http_response_code(400);
    echo json_encode(['error' => 'Invalid JSON payload']);
    exit;
}

$id = filter_var($input['id'] ?? null, FILTER_VALIDATE_INT);
$name = trim($input['name'] ?? '');
$status = trim($input['status'] ?? '');
$length = filter_var($input['length'] ?? null, FILTER_VALIDATE_FLOAT);
$coordinates = isset($input['coordinates']) ? json_encode($input['coordinates']) : null;

if (!$id) {
    http_response_code(400);
    echo json_encode(['error' => 'id is required']);
    exit;
}

try {
    $updates = [];
    $params = [':id' => $id];
    
    if ($name !== '') { $updates[] = 'name = :name'; $params[':name'] = $name; }
    if ($status !== '') { $updates[] = 'status = :status'; $params[':status'] = $status; }
    if ($length !== false && $length !== null) { $updates[] = 'length = :length'; $params[':length'] = $length; }
    if ($coordinates !== null) { $updates[] = 'coordinates = :coordinates'; $params[':coordinates'] = $coordinates; }

    if (empty($updates)) {
        echo json_encode(['status' => 'success', 'message' => 'No changes provided']);
        exit;
    }

    $sql = 'UPDATE roads SET ' . implode(', ', $updates) . ' WHERE id = :id';
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);

    echo json_encode(['status' => 'success', 'id' => $id]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to update: ' . $e->getMessage()]);
}
