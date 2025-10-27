<?php
session_start();
require_once 'config.php';

// REGISTER
if (isset($_POST['register-btn'])) {
    $name = trim($_POST['username']);
    $age = trim($_POST['age']);
    $email = trim($_POST['email']);
    $password = password_hash($_POST['password'], PASSWORD_DEFAULT);

    $checkEmail = $conn->query("SELECT email FROM user_info WHERE email = '$email'");

    if ($checkEmail->num_rows > 0) {
        $_SESSION['register_error'] = 'Email is already registered!';
        $_SESSION['active_form'] = 'register';
        header("Location: index.php");
        exit();
    } else {
        $conn->query("INSERT INTO user_info (username, age, email, password) VALUES('$name', '$age', '$email', '$password')");
        $_SESSION['active_form'] = 'login';
        header("Location: index.php");
        exit();
    }
}

// LOGIN
if (isset($_POST['login-btn'])) {
    $name = trim($_POST['username']);
    $password = $_POST['password'];

    $result = $conn->query("SELECT * FROM user_info WHERE username = '$name'");

    if ($result && $result->num_rows > 0) {
        $user = $result->fetch_assoc();

        if (password_verify($password, $user['password'])) {
            $_SESSION['name'] = $user['username'];
            header("Location: home.php");
            exit();
        } else {
            $_SESSION['login_error'] = 'Incorrect password';
        }
    } else {
        $_SESSION['login_error'] = 'User not found';
    }

    $_SESSION['active_form'] = 'login';
    header("Location: index.php");
    exit();
}
?>
