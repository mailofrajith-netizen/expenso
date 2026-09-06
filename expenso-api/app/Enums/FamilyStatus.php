<?php

namespace App\Enums;

enum FamilyStatus: string
{
    case Pending  = 'pending';
    case Approved = 'approved';
    case Rejected = 'rejected';
}
