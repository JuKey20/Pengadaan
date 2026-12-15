<?php

namespace App\Mail;

use App\Models\Organization;
use App\Models\PurchaseRequest;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ApprovalRequestMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Organization $organization,
        public PurchaseRequest $purchaseRequest,
        public User $approver,
        public int $stepNumber,
        public string $approvalUrl,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: sprintf(
                '[%s] Persetujuan PR %s - %s',
                $this->organization->name,
                $this->purchaseRequest->pr_no,
                $this->purchaseRequest->title,
            ),
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'mail.approval-request',
        );
    }
}
