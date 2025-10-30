<?php
session_start();

$error = [
    'login' => $_SESSION['login_error'] ?? '',
    'register' => $_SESSION['register_error'] ?? ''
];
$activeForm = $_SESSION['active_form'] ?? 'login';

unset($_SESSION['login_error'], $_SESSION['register_error'], $_SESSION['active_form']);

function showError($error) {
    return !empty($error) ? "<p class='error-message'>$error</p>" : '';
}

function isActiveForm($formName, $activeForm) {
    return $formName === $activeForm ? 'active' : '';
}
?>

<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <link rel="stylesheet" href="css/login-styles.css">
    <script src="script.js"></script>
    <title>RED EYE</title>
</head>
<body>
    
      <header class="site-header">
    <div class="brand">
      <h1> <span class="red">RED</span> EYE</h1>
      <span class="tag">track • discover • organize</span>
    </div>
    </header>

    <div class="box">

        <div class="form-elem <?= isActiveForm('register', $activeForm); ?>" id="register-form">
            <form action="login_reg.php" method="post">
                <h2>Register</h2>
                <?= showError($error['register']); ?>
                <input type="text" name="username" placeholder="Username" required>
                <input type="number" name="age" placeholder="Age" required>
                <input type="email" name="email" placeholder="Email" required>
                <input type="password" name="password" placeholder="Password" required>
                <button type="submit" name="register-btn">Submit</button>
                <p>Already part of the community? <a href="#" onclick="showForm('login-form')">Login</a></p>
            </form>
        </div>

        <div class="form-elem <?= isActiveForm('login', $activeForm); ?>" id="login-form">
            <form action="login_reg.php" method="post">
                <h2>Login</h2>
                <?= showError($error['login']); ?>
                <input type="text" name="username" placeholder="Username" required>
                <input type="password" name="password" placeholder="Password" required>
                <button type="submit" name="login-btn">Submit</button>
                <p>Haven't joined the community yet? <a href="#" onclick="showForm('register-form')">Register</a></p>
            </form>
        </div>

    </div>
</body>
</html>
