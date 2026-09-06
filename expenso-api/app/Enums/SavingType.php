<?php

namespace App\Enums;

enum SavingType: string
{
    case Fd             = 'fd';
    case Rd             = 'rd';
    case SavingsAccount = 'savings_account';
    case Ppf            = 'ppf';
    case MutualFund     = 'mutual_fund';
    case GoldEtf        = 'gold_etf';
    case Stocks         = 'stocks';
    case Other          = 'other';
}
