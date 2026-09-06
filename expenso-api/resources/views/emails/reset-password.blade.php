<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reset Your Password</title>
    <style>
        body { font-family: Arial, sans-serif; background: #f4f4f4; margin: 0; padding: 20px; }
        .container { max-width: 560px; margin: 0 auto; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
        .header { background: #0F7A99; padding: 32px; text-align: center; }
        .header h1 { color: #fff; margin: 0; font-size: 24px; }
        .body { padding: 32px; }
        .body p { color: #444; line-height: 1.6; margin: 0 0 16px; }
        .btn { display: inline-block; background: #0F7A99; color: #fff; text-decoration: none; padding: 12px 28px; border-radius: 6px; font-weight: bold; margin: 16px 0; }
        .footer { padding: 20px 32px; background: #f8f8f8; color: #888; font-size: 12px; text-align: center; }
        .link { word-break: break-all; color: #0F7A99; font-size: 12px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Expenso</h1>
        </div>
        <div class="body">
            <p>Hi <strong>{{ $userName }}</strong>,</p>
            <p>We received a request to reset your Expenso password. Click the button below to set a new password. This link expires in 60 minutes.</p>
            <p style="text-align:center">
                <a href="{{ $resetUrl }}" class="btn">Reset Password</a>
            </p>
            <p>If you did not request a password reset, no action is needed — your password will remain unchanged.</p>
            <p>If the button doesn't work, copy and paste this link:</p>
            <p class="link">{{ $resetUrl }}</p>
        </div>
        <div class="footer">
            If you did not request this, you can safely ignore this email.
        </div>
    </div>
</body>
</html>
