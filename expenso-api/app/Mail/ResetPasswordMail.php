<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ResetPasswordMail extends Mailable
{
    use Queueable, SerializesModels;

    public string $resetUrl;
    public string $userName;

    public function __construct(User $user, string $token)
    {
        $this->userName = $user->name;
        $this->resetUrl = env('FRONTEND_URL', 'https://clodexit.com')
            . '/reset-password?token=' . $token
            . '&email=' . urlencode($user->email);
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Reset Your Expenso Password');
    }

    public function content(): Content
    {
        return new Content(view: 'emails.reset-password');
    }
}
