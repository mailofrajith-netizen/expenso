<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <title>Family Registration Update</title>
    <style>
        body { font-family: Arial, sans-serif; background: #f4f4f4; margin: 0; padding: 20px; }
        .container { max-width: 560px; margin: 0 auto; background: #fff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.08); }
        .header { background: {{ $status === 'approved' ? '#0F7A99' : '#991b1b' }}; padding: 32px; text-align: center; }
        .header h1 { color: #fff; margin: 0; font-size: 24px; }
        .body { padding: 32px; }
        .body p { color: #444; line-height: 1.6; margin: 0 0 16px; }
        .badge { display: inline-block; padding: 6px 16px; border-radius: 20px; font-weight: bold; font-size: 14px; }
        .approved { background: #d1fae5; color: #065f46; }
        .rejected { background: #fee2e2; color: #991b1b; }
        .btn { display: inline-block; background: #0F7A99; color: #fff; text-decoration: none; padding: 12px 28px; border-radius: 6px; font-weight: bold; margin: 16px 0; }
        .reason-box { background: #fef2f2; border-left: 4px solid #ef4444; padding: 12px 16px; border-radius: 4px; color: #7f1d1d; margin: 12px 0; }
        .footer { padding: 20px 32px; background: #f8f8f8; color: #888; font-size: 12px; text-align: center; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>Expenso</h1>
        </div>
        <div class="body">
            <p>Hi <strong>{{ $admin->name }}</strong>,</p>

            @if($status === 'approved')
                <p>Great news! Your family registration for <strong>{{ $family->name }}</strong> has been approved.</p>
                <p><span class="badge approved">✓ Approved</span></p>
                <p>You can now log in to Expenso and start managing your family's finances.</p>
                <p style="text-align:center">
                    <a href="{{ env('FRONTEND_URL', 'https://clodexit.com') }}/login" class="btn">Log In to Expenso</a>
                </p>
            @else
                <p>We regret to inform you that your family registration for <strong>{{ $family->name }}</strong> has been rejected.</p>
                <p><span class="badge rejected">✗ Rejected</span></p>
                @if($reason)
                    <p>Reason:</p>
                    <div class="reason-box">{{ $reason }}</div>
                @endif
                <p>If you believe this is a mistake, please contact support.</p>
            @endif
        </div>
        <div class="footer">
            &copy; {{ date('Y') }} Expenso. All rights reserved.
        </div>
    </div>
</body>
</html>
