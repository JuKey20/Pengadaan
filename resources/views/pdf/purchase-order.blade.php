<!DOCTYPE html>
<html lang="{{ $isIndonesian ? 'id' : 'en' }}">
<head>
    <meta charset="utf-8">
    <title>{{ $po->po_no }}</title>
    <style>
        @page { margin: 28px 32px; }
        body { font-family: DejaVu Sans, Arial, sans-serif; font-size: 11px; color: #0F172A; line-height: 1.45; }
        .header-table { width: 100%; border-collapse: collapse; margin-bottom: 18px; border-bottom: 2px solid #0F172A; padding-bottom: 12px; }
        .logo-img { max-height: 48px; max-width: 180px; }
        .doc-title { font-size: 20px; font-weight: bold; color: #0F172A; margin: 0; letter-spacing: 0.04em; }
        .doc-no { font-size: 13px; font-weight: bold; color: #059669; margin: 4px 0 0 0; }
        .meta-grid { width: 100%; border-collapse: collapse; margin-bottom: 18px; }
        .meta-box { width: 50%; vertical-align: top; padding: 10px 12px; border: 1px solid #E2E8F0; background-color: #F8FAFC; }
        .meta-label { font-size: 9px; text-transform: uppercase; letter-spacing: 0.06em; color: #64748B; margin: 0 0 4px 0; font-weight: bold; }
        .meta-value { margin: 0; font-size: 11px; color: #0F172A; }
        .items-table { width: 100%; border-collapse: collapse; margin-bottom: 16px; }
        .items-table th { background-color: #0F172A; color: #FFFFFF; font-size: 9.5px; text-transform: uppercase; letter-spacing: 0.04em; padding: 8px 8px; text-align: left; }
        .items-table td { border-bottom: 1px solid #E2E8F0; padding: 8px 8px; vertical-align: top; }
        .num { text-align: right; white-space: nowrap; }
        .totals-wrap { width: 100%; border-collapse: collapse; margin-top: 8px; }
        .totals-table { width: 260px; margin-left: auto; border-collapse: collapse; }
        .totals-table td { padding: 5px 8px; border-bottom: 1px solid #E2E8F0; }
        .grand-row td { border-top: 2px solid #0F172A; border-bottom: 2px solid #0F172A; font-size: 13px; font-weight: bold; color: #0F172A; padding: 8px; }
        .footer-table { width: 100%; border-collapse: collapse; margin-top: 24px; border-top: 1px solid #E2E8F0; padding-top: 12px; }
        .muted { color: #64748B; font-size: 9.5px; }
        .badge { display: inline-block; padding: 2px 7px; border-radius: 4px; font-size: 9px; font-weight: bold; background-color: #ECFDF5; color: #047857; border: 1px solid #A7F3D0; }
    </style>
</head>
<body>
    <table class="header-table">
        <tr>
            <td style="vertical-align:top;padding-bottom:10px;">
                @if ($logoDataUri !== null)
                    <img src="{{ $logoDataUri }}" alt="{{ $organization->name }}" class="logo-img"><br>
                @endif
                <strong style="font-size:14px;">{{ $organization->name }}</strong>
                <div class="muted">{{ $po->department ? $po->department->code.' · '.$po->department->name : '' }}</div>
            </td>
            <td style="text-align:right;vertical-align:top;padding-bottom:10px;">
                <p class="doc-title">{{ $isIndonesian ? 'PESANAN PEMBELIAN' : 'PURCHASE ORDER' }}</p>
                <p class="doc-no">{{ $po->po_no }}</p>
                <div class="muted" style="margin-top:4px;">
                    {{ $isIndonesian ? 'Tanggal Terbit' : 'Issue Date' }}: {{ $po->created_at ? $po->created_at->format('d M Y') : now()->format('d M Y') }}<br>
                    {{ $isIndonesian ? 'Termin Pembayaran' : 'Payment Terms' }}: NET {{ $po->pay_days }} {{ $isIndonesian ? 'Hari' : 'Days' }}
                </div>
                <div style="margin-top:6px;">
                    <span class="badge">{{ $po->buy_type->value === 'goods' ? ($isIndonesian ? 'BARANG FISIK (3-WAY)' : 'PHYSICAL GOODS (3-WAY)') : ($isIndonesian ? 'JASA / LANGGANAN (2-WAY)' : 'SERVICE (2-WAY)') }}</span>
                </div>
            </td>
        </tr>
    </table>

    <table class="meta-grid">
        <tr>
            <td class="meta-box">
                <p class="meta-label">{{ $isIndonesian ? 'Kepada Vendor / Supplier' : 'Vendor / Supplier' }}</p>
                <p class="meta-value"><strong>{{ $po->vendor ? $po->vendor->name : '-' }}</strong></p>
                @if ($po->vendor && $po->vendor->pic_name)
                    <p class="meta-value">PIC: {{ $po->vendor->pic_name }}</p>
                @endif
                @if ($po->vendor && $po->vendor->email)
                    <p class="meta-value">{{ $po->vendor->email }}</p>
                @endif
                @if ($po->vendor && $po->vendor->wa_phone)
                    <p class="meta-value">WA: {{ $po->vendor->wa_phone }}</p>
                @endif
                @if ($po->vendor && $po->vendor->tax_id)
                    <p class="meta-value">{{ $isIndonesian ? 'NPWP / Tax ID' : 'Tax ID' }}: {{ $po->vendor->tax_id }}</p>
                @endif
            </td>
            <td class="meta-box">
                <p class="meta-label">{{ $isIndonesian ? 'Alamat Pengiriman & Referensi' : 'Ship To & Reference' }}</p>
                <p class="meta-value">{{ $po->ship_addr ?: ($isIndonesian ? 'Sesuai koordinasi dengan pemohon' : 'As coordinated with requester') }}</p>
                @if ($po->purchaseRequest)
                    <p class="meta-value" style="margin-top:6px;"><strong>Ref PR:</strong> {{ $po->purchaseRequest->pr_no }}</p>
                @endif
                @if ($po->issuedBy)
                    <p class="meta-value"><strong>{{ $isIndonesian ? 'Diterbitkan Oleh' : 'Issued By' }}:</strong> {{ $po->issuedBy->name }}</p>
                @endif
            </td>
        </tr>
    </table>

    <table class="items-table">
        <thead>
            <tr>
                <th style="width:5%;">#</th>
                <th style="width:45%;">{{ $isIndonesian ? 'Deskripsi Barang / Jasa' : 'Item / Service Description' }}</th>
                <th class="num" style="width:14%;">{{ $isIndonesian ? 'Qty' : 'Qty' }}</th>
                <th class="num" style="width:18%;">{{ $isIndonesian ? 'Harga Satuan' : 'Unit Price' }}</th>
                <th class="num" style="width:18%;">{{ $isIndonesian ? 'Jumlah' : 'Line Total' }}</th>
            </tr>
        </thead>
        <tbody>
            @foreach ($po->items as $index => $item)
                <tr>
                    <td>{{ $index + 1 }}</td>
                    <td>
                        <strong>{{ $item->item_name }}</strong>
                        @if ($item->desc)
                            <div class="muted">{{ $item->desc }}</div>
                        @endif
                    </td>
                    <td class="num">{{ rtrim(rtrim(number_format((float) $item->qty_ord, 4, '.', ','), '0'), '.') }} {{ $item->unit }}</td>
                    <td class="num">{{ $po->currency }} {{ number_format((float) $item->unit_price, 2) }}</td>
                    <td class="num"><strong>{{ $po->currency }} {{ number_format((float) $item->line_total, 2) }}</strong></td>
                </tr>
            @endforeach
        </tbody>
    </table>

    <table class="totals-wrap">
        <tr>
            <td style="vertical-align:top;padding-right:16px;">
                @if ($po->notes)
                    <p class="meta-label">{{ $isIndonesian ? 'Catatan Pesanan' : 'Order Notes' }}</p>
                    <p class="meta-value">{{ $po->notes }}</p>
                @endif
            </td>
            <td style="width:270px;vertical-align:top;">
                <table class="totals-table">
                    <tr>
                        <td class="muted">{{ $isIndonesian ? 'Subtotal' : 'Subtotal' }}</td>
                        <td class="num">{{ $po->currency }} {{ number_format((float) $po->subtotal, 2) }}</td>
                    </tr>
                    <tr>
                        <td class="muted">{{ $organization->tax_lbl }} ({{ number_format((float) $po->tax_pct, 2) }}%)</td>
                        <td class="num">{{ $po->currency }} {{ number_format((float) $po->tax_amt, 2) }}</td>
                    </tr>
                    <tr class="grand-row">
                        <td>{{ $isIndonesian ? 'TOTAL' : 'GRAND TOTAL' }}</td>
                        <td class="num">{{ $po->currency }} {{ number_format((float) $po->total_amt, 2) }}</td>
                    </tr>
                </table>
            </td>
        </tr>
    </table>

    <table class="footer-table">
        <tr>
            <td style="vertical-align:middle;width:78%;">
                <p style="margin:0 0 4px 0;font-weight:bold;">{{ $isIndonesian ? 'Dokumen Resmi Disetujui Secara Elektronik' : 'Electronically Approved Official Document' }}</p>
                <p class="muted" style="margin:0;">
                    {{ $isIndonesian
                        ? 'Dokumen ini diterbitkan melalui sistem Pengadaan dan sah tanpa tanda tangan basah. Pindai kode QR di samping untuk verifikasi keaslian pesanan.'
                        : 'This purchase order was issued electronically via Pengadaan and is valid without a wet signature. Scan the QR code to verify authenticity.' }}
                </p>
                <p class="muted" style="margin:4px 0 0 0;">ID: {{ $po->ulid }}</p>
            </td>
            <td style="text-align:right;vertical-align:middle;width:22%;">
                @if ($qrDataUri !== null)
                    <img src="{{ $qrDataUri }}" alt="QR Verification" width="84" height="84">
                @endif
            </td>
        </tr>
    </table>
</body>
</html>
