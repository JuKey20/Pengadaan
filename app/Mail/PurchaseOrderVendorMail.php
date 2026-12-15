<?php

namespace App\Mail;

use App\Models\Organization;
use App\Models\PurchaseOrder;
use App\Models\Vendor;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Storage;

class PurchaseOrderVendorMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public Organization $organization,
        public PurchaseOrder $purchaseOrder,
        public Vendor $vendor,
        public string $vendorPortalUrl,
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: sprintf(
                '[%s] Purchase Order %s',
                $this->organization->name,
                $this->purchaseOrder->po_no,
            ),
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'mail.purchase-order-vendor',
        );
    }

    /**
     * @return list<Attachment>
     */
    public function attachments(): array
    {
        $pdfPath = $this->purchaseOrder->pdf_path;
        if ($pdfPath === null || $pdfPath === '' || ! Storage::disk('local')->exists($pdfPath)) {
            return [];
        }

        return [
            Attachment::fromStorageDisk('local', $pdfPath)
                ->as("{$this->purchaseOrder->po_no}.pdf")
                ->withMime('application/pdf'),
        ];
    }
}
