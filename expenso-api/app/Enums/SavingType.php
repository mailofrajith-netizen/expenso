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
    // Added for the dashboard Savings card. `savings.type` is a varchar, not a
    // MySQL enum, so new cases need no column migration.
    case Sip            = 'sip';
    case Insurance      = 'insurance';
    case Other          = 'other';
}
