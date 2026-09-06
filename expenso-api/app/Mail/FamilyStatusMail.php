<?php

namespace App\Mail;

use App\Models\Family;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class FamilyStatusMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public User   $admin,
        public Family $family,
        public string $status,
        public ?string $reason = null
    ) {}

    public function envelope(): Envelope
    {
        $subject = $this->status === 'approved'
            ? 'Your Expenso Family Registration is Approved!'
            : 'Your Expenso Family Registration Update';

        return new Envelope(subject: $subject);
    }

    public function content(): Content
    {
        return new Content(view: 'emails.family-status');
    }
}
