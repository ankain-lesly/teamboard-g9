<?php

return [
    'name' => env('COMPANY_NAME', 'Verdelog Express'),
    'legal_name' => env('COMPANY_LEGAL_NAME', 'Verdelog Express LLC'),
    'phone' => env('COMPANY_PHONE', ''),
    'email' => env('COMPANY_EMAIL', ''),
    'billing_email' => env('COMPANY_EMAIL_BILLING', env('COMPANY_EMAIL', '')),
    'website' => env('COMPANY_WEBSITE', 'https://verdelogexpress.com'),
    'receipt_number_prefix' => env('RECEIPT_NUMBER_PREFIX', 'RCP'),
    // 'receipt_disclaimer' => 'This invoice is computer-generated and valid without a handwritten signature.',
    'receipt_disclaimer' => '',
    'receipt_terms_short' => 'Payment is due upon receipt unless otherwise agreed. Disputes must be reported within 14 days of the issue date.',
];
