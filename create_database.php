<?php
/**
 * Example PHP script to create a MySQL database.
 *
 * Replace the placeholder values (host, username, password) with your
 * actual MySQL credentials before running the script.
 */
$host = 'localhost';          // MySQL server host
$username = 'root';           // MySQL username
$password = '';               // MySQL password (empty for XAMPP default)
$dbName = 'my_new_database'; // Name of the database to create

// Create a connection to the MySQL server (no specific database selected yet)
$conn = new mysqli($host, $username, $password);

// Check connection
if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}

// Create the database
$sql = "CREATE DATABASE IF NOT EXISTS `$dbName` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci";
if ($conn->query($sql) === TRUE) {
    echo "Database '$dbName' created successfully.";
} else {
    echo "Error creating database: " . $conn->error;
}

// Close the connection
$conn->close();
?>
