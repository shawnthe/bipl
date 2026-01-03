<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST');
header('Access-Control-Allow-Headers: Content-Type');

$host = 'localhost';
$dbname = 'nrispat_bi';
$username = 'root';
$password = '';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch(PDOException $e) {
    die(json_encode(['success' => false, 'message' => 'DB Connection failed']));
}

$input = json_decode(file_get_contents('php://input'), true);
$action = $_GET['action'] ?? $input['action'] ?? '';

if ($action === 'save_item') {
    $data = $input['data'];
    if (empty($data['code']) || empty($data['name'])) {
        echo json_encode(['success' => false, 'message' => 'Code & Name required']);
        exit;
    }
    
    $sql = $data['id'] ? 
        "UPDATE items SET code=?, name=?, category=?, uom=?, hsn=?, gst=?, purchase_rate=?, sales_rate=?, status=?, batch_required=?, serial_required=?, expiry_required=? WHERE id=?" :
        "INSERT INTO items (code, name, category, uom, hsn, gst, purchase_rate, sales_rate, status, batch_required, serial_required, expiry_required, created_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())";
    
    $stmt = $pdo->prepare($sql);
    $params = [$data['code'], $data['name'], $data['category'], $data['uom'], $data['hsn'], $data['gst'], 
               $data['purchase_rate'], $data['sales_rate'], $data['status'], $data['batch_required'], 
               $data['serial_required'], $data['expiry_required']];
    
    if ($data['id']) $params[] = $data['id'];
    $stmt->execute($params);
    
    echo json_encode(['success' => true, 'message' => 'Item saved']);
    
} elseif ($action === 'load_items') {
    $search = $_GET['search'] ?? '';
    $category = $_GET['category'] ?? '';
    
    $sql = "SELECT * FROM items WHERE 1=1";
    $params = [];
    
    if ($search) {
        $sql .= " AND (code LIKE ? OR name LIKE ? OR hsn LIKE ?)";
        $params[] = "%$search%"; $params[] = "%$search%"; $params[] = "%$search%";
    }
    if ($category) {
        $sql .= " AND category = ?";
        $params[] = $category;
    }
    
    $sql .= " ORDER BY name LIMIT 100";
    
    $stmt = $pdo->prepare($sql);
    $stmt->execute($params);
    $items = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode(['success' => true, 'data' => $items]);
}
?>
