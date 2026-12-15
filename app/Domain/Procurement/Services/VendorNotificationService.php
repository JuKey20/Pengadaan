<?php

namespace App\Domain\Procurement\Services;

use App\Mail\PurchaseOrderVendorMail;
use App\Models\Organization;
use App\Models\PurchaseOrder;
use App\Models\Vendor;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class VendorNotificationService
{
    public function dispatchPurchaseOrder(
        Organization $organization,
        PurchaseOrder $purchaseOrder,
        Vendor $vendor,
        string $plainToken,
    ): string {
        $vendorPortalUrl = route('vendor-portal.show', ['token' => $plainToken]);

        if (app()->environment(['local', 'testing'])) {
            Cache::put(
                $this->devLinkCacheKey($purchaseOrder->id),
                $vendorPortalUrl,
                now()->addDays(MagicLinkService::VENDOR_TTL_DAYS),
            );
        }

        $this->sendEmail($organization, $purchaseOrder, $vendor, $vendorPortalUrl);
        $this->sendWhatsApp($organization, $purchaseOrder, $vendor, $vendorPortalUrl);

        return $vendorPortalUrl;
    }

    public function getDevVendorUrl(int $purchaseOrderId): ?string
    {
        if (! app()->environment(['local', 'testing'])) {
            return null;
        }

        $cached = Cache::get($this->devLinkCacheKey($purchaseOrderId));

        return is_string($cached) && $cached !== '' ? $cached : null;
    }

    public function forgetDevVendorUrl(int $purchaseOrderId): void
    {
        Cache::forget($this->devLinkCacheKey($purchaseOrderId));
    }

    private function devLinkCacheKey(int $purchaseOrderId): string
    {
        return "dev_vendor_link:po:{$purchaseOrderId}";
    }

    private function sendEmail(
        Organization $organization,
        PurchaseOrder $purchaseOrder,
        Vendor $vendor,
        string $vendorPortalUrl,
    ): void {
        if ($vendor->email === null || trim($vendor->email) === '') {
            return;
        }

        try {
            Mail::to($vendor->email)->send(new PurchaseOrderVendorMail(
                organization: $organization,
                purchaseOrder: $purchaseOrder,
                vendor: $vendor,
                vendorPortalUrl: $vendorPortalUrl,
            ));
        } catch (Throwable $exception) {
            Log::warning('Failed sending vendor PO email notification.', [
                'po_no' => $purchaseOrder->po_no,
                'vendor_id' => $vendor->id,
                'error' => $exception->getMessage(),
            ]);
        }
    }

    private function sendWhatsApp(
        Organization $organization,
        PurchaseOrder $purchaseOrder,
        Vendor $vendor,
        string $vendorPortalUrl,
    ): void {
        $phone = $vendor->wa_phone;
        $message = sprintf(
            "[%s] Pesanan Pembelian %s\nTotal: %s %s (NET %d hari)\nUnduh PDF, Konfirmasi ETA & Unggah Invoice tanpa login: %s",
            $organization->name,
            $purchaseOrder->po_no,
            $purchaseOrder->currency,
            number_format((float) $purchaseOrder->total_amt, 2),
            $purchaseOrder->pay_days,
            $vendorPortalUrl,
        );

        if ($organization->wa_driver === 'log') {
            Log::info('WhatsApp vendor PO notification (log driver).', [
                'org_id' => $organization->id,
                'po_no' => $purchaseOrder->po_no,
                'vendor_id' => $vendor->id,
                'wa_phone' => $phone,
                'vendor_url' => $vendorPortalUrl,
            ]);

            return;
        }

        if ($phone === null || trim($phone) === '') {
            return;
        }

        try {
            if ($organization->wa_driver === 'fonnte') {
                $token = config('services.fonnte.token');
                if (is_string($token) && $token !== '') {
                    Http::timeout(5)
                        ->withHeaders(['Authorization' => $token])
                        ->post('https://api.fonnte.com/send', [
                            'target' => $phone,
                            'message' => $message,
                        ]);
                }

                return;
            }

            if ($organization->wa_driver === 'meta_cloud') {
                $token = config('services.meta_wa.token');
                $phoneNumberId = config('services.meta_wa.phone_id');
                if (is_string($token) && $token !== '' && is_string($phoneNumberId) && $phoneNumberId !== '') {
                    Http::timeout(5)
                        ->withToken($token)
                        ->post("https://graph.facebook.com/v21.0/{$phoneNumberId}/messages", [
                            'messaging_product' => 'whatsapp',
                            'to' => $phone,
                            'type' => 'text',
                            'text' => ['body' => $message],
                        ]);
                }
            }
        } catch (Throwable $exception) {
            Log::warning('Failed sending vendor PO WhatsApp notification.', [
                'driver' => $organization->wa_driver,
                'po_no' => $purchaseOrder->po_no,
                'error' => $exception->getMessage(),
            ]);
        }
    }
}
