<?php

namespace App\Domain\Procurement\Services;

use App\Mail\ApprovalRequestMail;
use App\Models\ApprovalStep;
use App\Models\Organization;
use App\Models\OrganizationMember;
use App\Models\PurchaseRequest;
use App\Models\User;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Throwable;

class ApprovalNotificationService
{
    public function dispatchForStep(
        Organization $organization,
        PurchaseRequest $purchaseRequest,
        ApprovalStep $step,
        User $approver,
        string $plainToken,
    ): string {
        $approvalUrl = route('magic-approval.show', ['token' => $plainToken]);

        if (app()->environment(['local', 'testing'])) {
            Cache::put(
                $this->devLinkCacheKey($step->id),
                $approvalUrl,
                now()->addHours(MagicLinkService::TTL_HOURS),
            );
        }

        $this->sendEmail($organization, $purchaseRequest, $approver, $step->step_no, $approvalUrl);
        $this->sendWhatsApp($organization, $purchaseRequest, $approver, $step->step_no, $approvalUrl);
        $this->sendSlack($organization, $purchaseRequest, $approver, $step->step_no, $approvalUrl);

        return $approvalUrl;
    }

    public function getDevApprovalUrl(int $stepId): ?string
    {
        if (! app()->environment(['local', 'testing'])) {
            return null;
        }

        $cached = Cache::get($this->devLinkCacheKey($stepId));

        return is_string($cached) && $cached !== '' ? $cached : null;
    }

    public function forgetDevApprovalUrl(int $stepId): void
    {
        Cache::forget($this->devLinkCacheKey($stepId));
    }

    private function devLinkCacheKey(int $stepId): string
    {
        return "dev_magic_link:step:{$stepId}";
    }

    private function sendEmail(
        Organization $organization,
        PurchaseRequest $purchaseRequest,
        User $approver,
        int $stepNumber,
        string $approvalUrl,
    ): void {
        try {
            Mail::to($approver->email)->send(new ApprovalRequestMail(
                organization: $organization,
                purchaseRequest: $purchaseRequest,
                approver: $approver,
                stepNumber: $stepNumber,
                approvalUrl: $approvalUrl,
            ));
        } catch (Throwable $exception) {
            Log::warning('Failed sending approval email notification.', [
                'pr_no' => $purchaseRequest->pr_no,
                'approver_id' => $approver->id,
                'error' => $exception->getMessage(),
            ]);
        }
    }

    private function sendWhatsApp(
        Organization $organization,
        PurchaseRequest $purchaseRequest,
        User $approver,
        int $stepNumber,
        string $approvalUrl,
    ): void {
        $member = OrganizationMember::query()
            ->where('org_id', $organization->id)
            ->where('user_id', $approver->id)
            ->first(['wa_phone']);

        $phone = $member?->wa_phone;
        $message = sprintf(
            "[%s] PR %s menunggu persetujuan Tahap #%d.\nJudul: %s\nTotal: %s %s\nTinjau & Setujui 1-Klik: %s",
            $organization->name,
            $purchaseRequest->pr_no,
            $stepNumber,
            $purchaseRequest->title,
            $purchaseRequest->currency,
            number_format((float) $purchaseRequest->total_amt, 2),
            $approvalUrl,
        );

        if ($organization->wa_driver === 'log') {
            Log::info('WhatsApp approval notification (log driver).', [
                'org_id' => $organization->id,
                'pr_no' => $purchaseRequest->pr_no,
                'approver_id' => $approver->id,
                'wa_phone' => $phone,
                'approval_url' => $approvalUrl,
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
            Log::warning('Failed sending WhatsApp approval notification.', [
                'driver' => $organization->wa_driver,
                'pr_no' => $purchaseRequest->pr_no,
                'error' => $exception->getMessage(),
            ]);
        }
    }

    private function sendSlack(
        Organization $organization,
        PurchaseRequest $purchaseRequest,
        User $approver,
        int $stepNumber,
        string $approvalUrl,
    ): void {
        $webhookUrl = $organization->slack_url;
        if ($webhookUrl === null || ! str_starts_with($webhookUrl, 'https://')) {
            return;
        }

        try {
            Http::timeout(5)->post($webhookUrl, [
                'text' => sprintf(
                    '[%s] PR *%s* (%s %s) menunggu persetujuan Tahap #%d dari %s: %s',
                    $organization->name,
                    $purchaseRequest->pr_no,
                    $purchaseRequest->currency,
                    number_format((float) $purchaseRequest->total_amt, 2),
                    $stepNumber,
                    $approver->name,
                    $approvalUrl,
                ),
            ]);
        } catch (Throwable $exception) {
            Log::warning('Failed sending Slack approval webhook.', [
                'pr_no' => $purchaseRequest->pr_no,
                'error' => $exception->getMessage(),
            ]);
        }
    }
}
