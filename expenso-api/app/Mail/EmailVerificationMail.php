<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\URL;

class EmailVerificationMail extends Mailable
{
    use Queueable, SerializesModels;

    public string $verificationUrl;
    public string $familyName;

    public function __construct(public User $user)
    {
        $this->familyName    = $user->family?->name ?? $user->name;
        $this->verificationUrl = URL::temporarySignedRoute(
            'verify.email',
            now()->addHours(24),
            ['user' => $user->id, 'hash' => sha1($user->email)]
        );
    }

    public function envelope(): Envelope
    {
        return new Envelope(subject: 'Verify Your Expenso Email');
    }

    public function content(): Content
    {
        return new Content(view: 'emails.verify-email');
    }
}
