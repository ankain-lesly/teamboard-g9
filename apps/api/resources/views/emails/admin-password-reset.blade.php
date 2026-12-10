<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Admin Password Reset</title>
</head>
<body>
    <h1>Admin Password Reset</h1>
    <p>Hello {{ $user->username }},</p>
    <p>You requested a password reset. Click the link below to reset your password:</p>
    <p><a href="{{ $resetUrl }}">Reset Password</a></p>
    <p>This link will expire in 60 minutes.</p>
    <p>If you did not request this, please ignore this email.</p>
</body>
</html>
