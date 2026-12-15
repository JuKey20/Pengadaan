<!DOCTYPE html>
<html lang="{{ $organization->locale }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $purchaseOrder->po_no }}</title>
</head>
<body style="margin:0;padding:24px;background-color:#F8FAFC;font-family:Arial,Helvetica,sans-serif;color:#0F172A;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background-color:#FFFFFF;border:1px solid #E2E8F0;border-radius:8px;">
        <tr>
            <td style="padding:24px;">
                <p style="margin:0 0 8px 0;font-size:12px;text-transform:uppercase;letter-spacing:0.06em;color:#64748B;">
                    {{ $organization->name }} · Purchase Order
                </p>
                <h1 style="margin:0 0 12px 0;font-size:20px;line-height:1.3;color:#0F172A;">
                    {{ $purchaseOrder->po_no }}
                </h1>
                <p style="margin:0 0 16px 0;font-size:14px;line-height:1.5;color:#334155;">
                    Halo {{ $vendor->pic_name ?: $vendor->name }}, terlampir dokumen resmi Pesanan Pembelian (PO) dari {{ $organization->name }}.
                </p>

                <table role="presentation" width="100%" cellspacing="0" cellpadding="8" style="border-collapse:collapse;background-color:#F8FAFC;border:1px solid #E2E8F0;border-radius:6px;margin-bottom:20px;font-size:13px;">
                    <tr>
                        <td style="color:#64748B;border-bottom:1px solid #E2E8F0;">Total PO</td>
                        <td style="text-align:right;font-weight:bold;color:#0F172A;border-bottom:1px solid #E2E8F0;">
                            {{ $purchaseOrder->currency }} {{ number_format((float) $purchaseOrder->total_amt, 2) }}
                        </td>
                    </tr>
                    <tr>
                        <td style="color:#64748B;">Termin Pembayaran</td>
                        <td style="text-align:right;color:#0F172A;">NET {{ $purchaseOrder->pay_days }} Hari</td>
                    </tr>
                </table>

                <p style="margin:0 0 16px 0;">
                    <a href="{{ $vendorPortalUrl }}" style="display:inline-block;padding:12px 20px;background-color:#059669;color:#FFFFFF;text-decoration:none;font-weight:bold;font-size:14px;border-radius:6px;">
                        Konfirmasi Pesanan &amp; Unggah Invoice
                    </a>
                </p>

                <p style="margin:0;font-size:12px;color:#64748B;line-height:1.5;">
                    Anda dapat mengunduh PDF PO, mengisi estimasi tanggal kirim (ETA), dan mengunggah tagihan/invoice langsung melalui tautan aman di atas tanpa perlu membuat akun.
                </p>
            </td>
        </tr>
    </table>
</body>
</html>
