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
    $stmt = $pdo->query('SELECT id, name, no, latitude, longitude, status, radius FROM locations ORDER BY id ASC');
    $locations = $stmt->fetchAll();

    foreach ($locations as &$loc) {
        $loc['id'] = (int) $loc['id'];
        $loc['no'] = $loc['no'] !== null ? (int) $loc['no'] : null;
        $loc['latitude'] = (float) $loc['latitude'];
        $loc['longitude'] = (float) $loc['longitude'];
        $loc['radius'] = (int) ($loc['radius'] ?? 0);
    }

    echo json_encode($locations);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to fetch locations: ' . $e->getMessage()]);
}
