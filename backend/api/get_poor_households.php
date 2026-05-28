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
    $stmt = $pdo->query('SELECT id, head_name, family_count, poverty_level, latitude, longitude, notes, penghasilan, kondisi_rumah, kepemilikan_aset FROM poor_households ORDER BY id ASC');
    $rows = $stmt->fetchAll();

    foreach ($rows as &$row) {
        $row['id']               = (int) $row['id'];
        $row['family_count']     = (int) $row['family_count'];
        $row['latitude']         = (float) $row['latitude'];
        $row['longitude']        = (float) $row['longitude'];
        $row['penghasilan']      = (int) ($row['penghasilan'] ?? 1500000);
        $row['kondisi_rumah']    = (int) ($row['kondisi_rumah'] ?? 5);
        $row['kepemilikan_aset'] = (int) ($row['kepemilikan_aset'] ?? 5);
    }

    echo json_encode($rows);
} catch (PDOException $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to fetch poor households: ' . $e->getMessage()]);
}
