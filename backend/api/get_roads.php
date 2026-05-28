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
    $stmt = $pdo->query('SELECT id, name, status, length, coordinates FROM roads ORDER BY id ASC');
    $roads = $stmt->fetchAll(PDO::FETCH_ASSOC);

    foreach ($roads as &$road) {
        $road['id'] = (int) $road['id'];
        $road['length'] = (float) $road['length'];
        $road['coordinates'] = json_decode($road['coordinates'], true);
    }
    
    echo json_encode(['status' => 'success', 'data' => $roads]);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['status' => 'error', 'message' => 'Database error: ' . $e->getMessage()]);
}
