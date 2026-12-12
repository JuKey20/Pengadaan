<?php

namespace App\Enums;

enum PaymentStatus: string
{
    case Unpaid = 'unpaid';
    case Scheduled = 'scheduled';
    case Paid = 'paid';
}
