<!DOCTYPE html>
<html lang="{{ $organization->locale }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $purchaseRequest->pr_no }}</title>
</head>
<body style="margin:0;padding:24px;background-color:#F8FAFC;font-family:Arial,Helvetica,sans-serif;color:#0F172A;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:8px;">
        <tr>
            <td style="padding:24px;">
                <p style="margin:0 0 8px 0;font-size:12px;text-transform:uppercase;letter-spacing:0.06em;color:#64748B;">
                    {{ $organization->name }} · Tahap Persetujuan #{{ $stepNumber }}
                </p>
                <h1 style="margin:0 0 12px 0;font-size:20px;line-height:1.3;color:#0F172A;">
                    {{ $purchaseRequest->pr_no }}: {{ $purchaseRequest->title }}
                </h1>
                <p style="margin:0 0 16px 0;font-size:14px;line-height:1.5;color:#334155;">
                    Halo {{ $approver->name }}, ada permintaan pembelian yang menunggu persetujuan Anda.
                </p>

                <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="border-collapse:collapse;background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:6px;margin-bottom:20px;font-size:13px;">
                    <tr>
                        <td style="color:#64748B;border-bottom:1px solid #E2E8F0;">Total Pengajuan</td>
                        <td style="text-align:right;font-weight:bold;color:#0F172A;border-bottom:1px solid #E2E8F0;">
                            {{ $purchaseRequest->currency }} {{ number_format((float) $purchaseRequest->total_amt, 2) }}
                        </td>
                    </tr>
                    <tr>
                        <td style="color:#64748B;">Tipe Pembelian</td>
                        <td style="text-align:right;color:#0F172A;">
                            {{ $purchaseRequest->buy_type->value === 'goods' ? 'Barang Fisik (3-Way Match)' : 'Jasa / Langganan (2-Way Match)' }}
                        </td>
                    </tr>
                </table>

                @if ($purchaseRequest->over_bgt)
                    <p style="margin:0 0 16px 0;padding:10px 12px;background-color:#FEF2F2;border:1px solid #FECACA;border-radius:6px;font-size:13px;color:#B91C1C;">
                        Perhatian: Permintaan ini melebihi sisa anggaran departemen.
                    </p>
                @endif

                <p style="margin:0 0 16px 0;">
                    <a href="{{ $approvalUrl }}" style="display:inline-block;padding:12px 20px;background-color:#059669;color:#FFFFFF;text-decoration:none;font-weight:bold;font-size:14px;border-radius:6px;">
                        Tinjau &amp; Setujui dalam 1 Klik
                    </a>
                </p>

                <p style="margin:0;font-size:12px;color:#64748B;line-height:1.5;">
                    Tautan aman ini berlaku selama 72 jam dan hanya dapat digunakan 1 kali tanpa perlu login.
                </p>
            </td>
        </tr>
    </table>
</body>
</html>
