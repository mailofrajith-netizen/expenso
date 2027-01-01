<?php

// Browsers may call the API only from the web panel. The mobile app is not a
// browser, so CORS does not apply to it.
return [
    'paths'                    => ['api/*'],
    'allowed_methods'          => ['*'],
    'allowed_origins'          => array_values(array_unique(array_filter([
        rtrim((string) env('FRONTEND_URL'), '/'),
        'https://clodexit.com',
        'https://www.clodexit.com',
    ]))),
    'allowed_origins_patterns' => env('APP_ENV') === 'local' ? ['#^http://(localhost|127\.0\.0\.1)(:\d+)?$#'] : [],
    'allowed_headers'          => ['Accept', 'Authorization', 'Content-Type'],
    'exposed_headers'          => ['Content-Disposition'],
    'max_age'                  => 7200,
    'supports_credentials'     => false,
];
