<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/../db.php';

try {
    $stmt = $pdo->query('SELECT id, name, status, area, coordinates FROM lands ORDER BY id ASC');
    $lands = $stmt->fetchAll(PDO::FETCH_ASSOC);

    foreach ($lands as &$land) {
        $land['id'] = (int) $land['id'];
        $land['area'] = (float) $land['area'];
        $land['coordinates'] = json_decode($land['coordinates'], true);
    }
    
    echo json_encode(['status' => 'success', 'data' => $lands]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Database error: ' . $e->getMessage()]);
}
