<?php

namespace App\Enums;

enum InvoiceMatchStatus: string
{
    case Pending = 'pending';
    case Matched = 'matched';
    case VarianceDetected = 'variance_detected';
    case OverrideApproved = 'override_approved';
}
