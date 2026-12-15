<?php

namespace App\Enums;

enum AccountingExportFormat: string
{
    case Accurate = 'accurate';
    case Jurnal = 'jurnal';
    case Xero = 'xero';
    case QuickBooks = 'quickbooks';

    public function label(): string
    {
        return match ($this) {
            self::Accurate => 'Accurate Online',
            self::Jurnal => 'Mekari Jurnal',
            self::Xero => 'Xero',
            self::QuickBooks => 'QuickBooks Online',
        };
    }

    /**
     * @return list<string>
     */
    public function headers(): array
    {
        return match ($this) {
            self::Accurate => [
                'No. Faktur',
                'Tanggal',
                'Jatuh Tempo',
                'Kode Pemasok',
                'Nama Pemasok',
                'No. PO',
                'Departemen',
                'Deskripsi Item',
                'Kuantitas',
                'Harga Satuan',
                'Pajak',
                'Total',
                'Mata Uang',
                'Status Match',
                'Status Bayar',
            ],
            self::Jurnal => [
                '*BillNumber',
                '*VendorName',
                '*TransactionDate',
                '*DueDate',
                'Tags',
                '*ProductName',
                '*Quantity',
                '*UnitPrice',
                'TaxName',
                'LineTotal',
                'ReferenceNo',
                'Memo',
            ],
            self::Xero => [
                '*ContactName',
                '*InvoiceNumber',
                '*InvoiceDate',
                '*DueDate',
                'Reference',
                '*Description',
                '*Quantity',
                '*UnitAmount',
                '*AccountCode',
                '*TaxType',
                'Currency',
                'Total',
            ],
            self::QuickBooks => [
                '*BillNo',
                '*Supplier',
                '*BillDate',
                '*DueDate',
                'Terms',
                'Category',
                'Description',
                'Amount',
                'TaxAmount',
                'Currency',
                'Memo',
            ],
        };
    }

    /**
     * Zero-based column indices that hold numeric amounts/quantities for Excel XML typing.
     *
     * @return list<int>
     */
    public function numericColumnIndices(): array
    {
        return match ($this) {
            self::Accurate => [8, 9, 10, 11],
            self::Jurnal => [6, 7, 9],
            self::Xero => [6, 7, 11],
            self::QuickBooks => [7, 8],
        };
    }
}
