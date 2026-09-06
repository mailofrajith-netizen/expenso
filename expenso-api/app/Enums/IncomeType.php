<?php

namespace App\Enums;

enum IncomeType: string
{
    case Salary     = 'salary';
    case Freelance  = 'freelance';
    case Business   = 'business';
    case Investment = 'investment';
    case Rental     = 'rental';
    case Bonus      = 'bonus';
    case Gift       = 'gift';
    case Other      = 'other';
}
