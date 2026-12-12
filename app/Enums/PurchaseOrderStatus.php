<?php

namespace App\Enums;

enum PurchaseOrderStatus: string
{
    case Issued = 'issued';
    case Sent = 'sent';
    case VendorConfirmed = 'vendor_confirmed';
    case PartiallyReceived = 'partially_received';
    case Received = 'received';
    case Closed = 'closed';
    case Cancelled = 'cancelled';
}
