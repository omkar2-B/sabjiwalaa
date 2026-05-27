<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Headers: Content-Type");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    exit(0);
}

// Database Configuration
if ($_SERVER['HTTP_HOST'] === 'localhost' || $_SERVER['SERVER_ADDR'] === '127.0.0.1' || $_SERVER['HTTP_HOST'] === '127.0.0.1') {
    // Localhost (XAMPP) Settings
    $host = 'localhost';
    $username = 'root';
    $password = '';
    $dbName = 'my_new_database';
} else {
    // InfinityFree (Production) Settings - Replace these with details from your InfinityFree Control Panel
    $host = 'sql210.infinityfree.com';
    $username = 'if0_42033615';
    $password = 'omkar0212';  // Replace with your FTP / Hosting Account password from InfinityFree
    $dbName = 'if0_42033615_db';
}

// Connect to MySQL and Select Database
$conn = new mysqli($host, $username, $password, $dbName);

if ($conn->connect_error) {
    echo json_encode(["success" => false, "error" => "Database connection failed: " . $conn->connect_error]);
    exit();
}

$conn->set_charset("utf8mb4");

// 1. AUTO-CREATE TABLES IF THEY DO NOT EXIST
$conn->query("CREATE TABLE IF NOT EXISTS `categories` (
    `id` VARCHAR(50) PRIMARY KEY,
    `name` VARCHAR(100) NOT NULL
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");

$conn->query("CREATE TABLE IF NOT EXISTS `products` (
    `id` VARCHAR(50) PRIMARY KEY,
    `name` VARCHAR(255) NOT NULL,
    `category` VARCHAR(50) NOT NULL,
    `price` INT NOT NULL,
    `unit` VARCHAR(50) NOT NULL,
    `image` VARCHAR(255) DEFAULT NULL,
    `stock` VARCHAR(20) DEFAULT 'in',
    `description` TEXT DEFAULT NULL,
    `badge` VARCHAR(50) DEFAULT NULL
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");

$conn->query("CREATE TABLE IF NOT EXISTS `config` (
    `setting_key` VARCHAR(50) PRIMARY KEY,
    `setting_value` TEXT NOT NULL
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");

$conn->query("CREATE TABLE IF NOT EXISTS `orders` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `customer` VARCHAR(255) NOT NULL,
    `phone` VARCHAR(50) NOT NULL,
    `location` VARCHAR(255) DEFAULT NULL,
    `items` TEXT NOT NULL,
    `total` INT NOT NULL,
    `status` VARCHAR(50) DEFAULT 'Pending',
    `date` VARCHAR(50) NOT NULL,
    `timestamp` BIGINT NOT NULL,
    `payment` VARCHAR(50) DEFAULT 'COD'
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");

$conn->query("CREATE TABLE IF NOT EXISTS `users` (
    `id` INT AUTO_INCREMENT PRIMARY KEY,
    `name` VARCHAR(255) NOT NULL,
    `phone` VARCHAR(50) UNIQUE NOT NULL,
    `date` VARCHAR(50) NOT NULL
) CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");

// 2. SEED DEFAULT DATA IF DATABASE IS EMPTY
$catCountQuery = $conn->query("SELECT COUNT(*) as count FROM `categories`");
$catCount = $catCountQuery->fetch_assoc()['count'];

if ($catCount == 0) {
    // Seed Categories
    $conn->query("INSERT INTO `categories` (`id`, `name`) VALUES
        ('veg', 'भाजीपाला (Veg)'),
        ('fruit', 'ताजी फळे (Fruits)'),
        ('dry', 'सुका मेवा (Dry Fruits)')");

    // Seed Products
    $conn->query("INSERT INTO `products` (`id`, `name`, `category`, `price`, `unit`, `image`, `stock`, `description`, `badge`) VALUES
        ('1', 'मेथी भाजी', 'veg', 50, 'जुडी', 'https://gavathishetmal.com/assets/img_895369.webp', 'in', 'ताजी आणि नैसर्गिकरीत्या पिकवलेली मेथी भाजी.', 'ताजी'),
        ('2', 'चकावत भाजी', 'veg', 20, 'जुडी', 'https://gavathishetmal.com/assets/img_368297.webp', 'in', 'शुद्ध गावरान चव असलेली चकावत भाजी.', NULL),
        ('3', 'हापूस आंबा', 'fruit', 800, 'डझन', 'https://gavathishetmal.com/assets/img_114202.webp', 'in', 'अस्सल कोकणी हापूस आंबा, गोड आणि रसाळ.', 'Best Seller'),
        ('4', 'काजूगर', 'dry', 450, '500g', 'https://gavathishetmal.com/assets/img_458979.webp', 'in', 'उत्तम प्रतीचे आणि ताजे काजूगर.', NULL),
        ('5', 'फणस', 'fruit', 300, 'नग', 'https://gavathishetmal.com/assets/img_939729.webp', 'in', 'निसर्गदत्त गोडी असलेला ताजा फणस.', NULL)");

    // Seed Default Config
    $defaultConfig = [
        "name" => "सब्जीवाला",
        "slogan" => "शिवारातून थेट ताटात ...",
        "whatsapp" => "9552694772",
        "logo" => "https://gavathishetmal.com/assets/img_670175.webp",
        "hero" => "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=1350&q=80",
        "about" => "आम्ही थेट शेतकऱ्यांच्या शेतातून ताजा भाजीपाला आणि फळे आपल्या दारात पोहोचवतो.",
        "t1Name" => "संजय पाटील",
        "t1Text" => "भाजीपाला खरोखरच खूप ताजा आणि चवदार असतो. उत्तम सेवा!",
        "t2Name" => "वर्षा देशपांडे",
        "t2Text" => "हापूस आंब्याची चव अप्रतिम होती. डिलिव्हरी सुद्धा वेळेवर झाली.",
        "popupActive" => "yes",
        "popupMsg" => "सर्व उत्पादनावर 5% खास सूट .. त्वरा करा !!",
        "pass" => "gavathi123",
        "primaryColor" => "#1b5e20",
        "accentColor" => "#bf360c",
        "deliveryMr" => "उलवे, पनवेल, खारघर",
        "deliveryEn" => "Ulwe, Panvel, Kharghar",
        "deliveryPincodes" => "410206, 410218, 410221, 410208"
    ];
    $configJson = json_encode($defaultConfig, JSON_UNESCAPED_UNICODE);
    $stmt = $conn->prepare("INSERT INTO `config` (`setting_key`, `setting_value`) VALUES ('siteSettings', ?)");
    $stmt->bind_param("s", $configJson);
    $stmt->execute();
}

// 3. API ACTION ROUTER
$action = isset($_GET['action']) ? $_GET['action'] : '';

// For JSON POST requests
if (empty($action) && $_SERVER['REQUEST_METHOD'] === 'POST') {
    $input = json_decode(file_get_contents('php://input'), true);
    if (isset($input['action'])) {
        $action = $input['action'];
    }
} else {
    $input = $_POST;
}

switch ($action) {
    case 'get_data':
        // Load Settings
        $configQuery = $conn->query("SELECT `setting_value` FROM `config` WHERE `setting_key` = 'siteSettings'");
        $settings = [];
        if ($configQuery && $configQuery->num_rows > 0) {
            $settings = json_decode($configQuery->fetch_assoc()['setting_value'], true);
        }

        // Load Categories
        $catQuery = $conn->query("SELECT * FROM `categories`");
        $categories = [];
        while ($row = $catQuery->fetch_assoc()) {
            $categories[] = $row;
        }

        // Load Products
        $prodQuery = $conn->query("SELECT * FROM `products`");
        $products = [];
        while ($row = $prodQuery->fetch_assoc()) {
            $row['price'] = intval($row['price']);
            $products[] = $row;
        }

        echo json_encode([
            "success" => true,
            "settings" => $settings,
            "categories" => $categories,
            "products" => $products
        ]);
        break;

    case 'save_order':
        $customer = isset($input['customer']) ? $conn->real_escape_string($input['customer']) : '';
        $phone = isset($input['phone']) ? $conn->real_escape_string($input['phone']) : '';
        $location = isset($input['location']) ? $conn->real_escape_string($input['location']) : '';
        $items = isset($input['items']) ? $conn->real_escape_string($input['items']) : '';
        $total = isset($input['total']) ? intval($input['total']) : 0;
        $status = 'Pending';
        $date = date("d/m/Y");
        $timestamp = round(microtime(true) * 1000);
        $payment = isset($input['payment']) ? $conn->real_escape_string($input['payment']) : 'COD';

        if (empty($customer) || empty($phone) || empty($items)) {
            echo json_encode(["success" => false, "error" => "Required fields are missing."]);
            break;
        }

        $sql = "INSERT INTO `orders` (`customer`, `phone`, `location`, `items`, `total`, `status`, `date`, `timestamp`, `payment`) 
                VALUES ('$customer', '$phone', '$location', '$items', $total, '$status', '$date', $timestamp, '$payment')";

        if ($conn->query($sql) === TRUE) {
            $orderId = $conn->insert_id;
            echo json_encode(["success" => true, "id" => $orderId]);
        } else {
            echo json_encode(["success" => false, "error" => "SQL Error: " . $conn->error]);
        }
        break;

    case 'get_orders':
        $orderQuery = $conn->query("SELECT * FROM `orders` ORDER BY `timestamp` DESC");
        $orders = [];
        while ($row = $orderQuery->fetch_assoc()) {
            $row['docId'] = $row['id']; // map to frontend expectations
            $orders[] = $row;
        }
        echo json_encode(["success" => true, "orders" => $orders]);
        break;

    case 'update_order_status':
        $id = isset($input['id']) ? intval($input['id']) : 0;
        $status = isset($input['status']) ? $conn->real_escape_string($input['status']) : 'Pending';

        if ($id > 0) {
            $conn->query("UPDATE `orders` SET `status` = '$status' WHERE `id` = $id");
            echo json_encode(["success" => true]);
        } else {
            echo json_encode(["success" => false, "error" => "Invalid Order ID."]);
        }
        break;

    case 'delete_order':
        $id = isset($input['id']) ? intval($input['id']) : 0;
        if ($id > 0) {
            $conn->query("DELETE FROM `orders` WHERE `id` = $id");
            echo json_encode(["success" => true]);
        } else {
            echo json_encode(["success" => false, "error" => "Invalid Order ID."]);
        }
        break;

    case 'clear_all_orders':
        $conn->query("TRUNCATE TABLE `orders`");
        echo json_encode(["success" => true]);
        break;

    case 'save_product':
        $id = isset($input['id']) ? $conn->real_escape_string($input['id']) : '';
        $name = isset($input['name']) ? $conn->real_escape_string($input['name']) : '';
        $price = isset($input['price']) ? intval($input['price']) : 0;
        $unit = isset($input['unit']) ? $conn->real_escape_string($input['unit']) : '';
        $category = isset($input['category']) ? $conn->real_escape_string($input['category']) : '';
        $stock = isset($input['stock']) ? $conn->real_escape_string($input['stock']) : 'in';
        $image = isset($input['image']) ? $conn->real_escape_string($input['image']) : 'https://via.placeholder.com/150';
        $description = isset($input['description']) ? $conn->real_escape_string($input['description']) : '';
        $badge = isset($input['badge']) ? $conn->real_escape_string($input['badge']) : '';

        if (empty($name) || empty($category)) {
            echo json_encode(["success" => false, "error" => "Name and Category are required."]);
            break;
        }

        if (!empty($id)) {
            // Update
            $sql = "UPDATE `products` SET `name`='$name', `price`=$price, `unit`='$unit', `category`='$category', 
                    `stock`='$stock', `image`='$image', `description`='$description', `badge`='$badge' WHERE `id`='$id'";
        } else {
            // Create
            $id = uniqid();
            $sql = "INSERT INTO `products` (`id`, `name`, `category`, `price`, `unit`, `image`, `stock`, `description`, `badge`) 
                    VALUES ('$id', '$name', '$category', $price, '$unit', '$image', '$stock', '$description', '$badge')";
        }

        if ($conn->query($sql) === TRUE) {
            echo json_encode(["success" => true, "id" => $id]);
        } else {
            echo json_encode(["success" => false, "error" => $conn->error]);
        }
        break;

    case 'delete_product':
        $id = isset($input['id']) ? $conn->real_escape_string($input['id']) : '';
        if (!empty($id)) {
            $conn->query("DELETE FROM `products` WHERE `id` = '$id'");
            echo json_encode(["success" => true]);
        } else {
            echo json_encode(["success" => false, "error" => "Invalid Product ID."]);
        }
        break;

    case 'save_category':
        $id = isset($input['id']) ? $conn->real_escape_string($input['id']) : '';
        $name = isset($input['name']) ? $conn->real_escape_string($input['name']) : '';

        if (empty($id) || empty($name)) {
            echo json_encode(["success" => false, "error" => "ID and Name are required."]);
            break;
        }

        $sql = "INSERT INTO `categories` (`id`, `name`) VALUES ('$id', '$name') 
                ON DUPLICATE KEY UPDATE `name` = '$name'";
        
        if ($conn->query($sql) === TRUE) {
            echo json_encode(["success" => true]);
        } else {
            echo json_encode(["success" => false, "error" => $conn->error]);
        }
        break;

    case 'delete_category':
        $id = isset($input['id']) ? $conn->real_escape_string($input['id']) : '';
        if (!empty($id)) {
            $conn->query("DELETE FROM `categories` WHERE `id` = '$id'");
            echo json_encode(["success" => true]);
        } else {
            echo json_encode(["success" => false, "error" => "Invalid Category ID."]);
        }
        break;

    case 'save_settings':
        $settingsValue = isset($input['settings']) ? $input['settings'] : null;

        if ($settingsValue) {
            $settingsJson = json_encode($settingsValue, JSON_UNESCAPED_UNICODE);
            $stmt = $conn->prepare("INSERT INTO `config` (`setting_key`, `setting_value`) VALUES ('siteSettings', ?) 
                                    ON DUPLICATE KEY UPDATE `setting_value` = ?");
            $stmt->bind_param("ss", $settingsJson, $settingsJson);
            
            if ($stmt->execute()) {
                echo json_encode(["success" => true]);
            } else {
                echo json_encode(["success" => false, "error" => $stmt->error]);
            }
        } else {
            echo json_encode(["success" => false, "error" => "Settings data is missing."]);
        }
        break;

    case 'save_user':
        $name = isset($input['name']) ? $conn->real_escape_string($input['name']) : '';
        $phone = isset($input['phone']) ? $conn->real_escape_string($input['phone']) : '';
        $date = date("d/m/Y H:i");

        if (empty($name) || empty($phone)) {
            echo json_encode(["success" => false, "error" => "Name and Phone are required."]);
            break;
        }

        $sql = "INSERT INTO `users` (`name`, `phone`, `date`) VALUES ('$name', '$phone', '$date')
                ON DUPLICATE KEY UPDATE `name` = '$name', `date` = '$date'";

        if ($conn->query($sql) === TRUE) {
            echo json_encode(["success" => true]);
        } else {
            echo json_encode(["success" => false, "error" => $conn->error]);
        }
        break;

    case 'get_users':
        $userQuery = $conn->query("SELECT * FROM `users` ORDER BY `id` DESC");
        $users = [];
        while ($row = $userQuery->fetch_assoc()) {
            $row['docId'] = $row['id'];
            $users[] = $row;
        }
        echo json_encode(["success" => true, "users" => $users]);
        break;

    default:
        echo json_encode(["success" => false, "error" => "Invalid API Action."]);
        break;
}

$conn->close();
?>
