<?php

/*
 * Web Push (VAPID) keys for expense reminders.
 *
 * The keys live only in the server's .env. `php artisan expenso:push-keys`
 * creates them the first time (the deploy pipeline runs it) and never
 * replaces existing ones — new keys would silently orphan every device that
 * already subscribed.
 */
return [
    'public_key'  => env('VAPID_PUBLIC_KEY'),
    'private_key' => env('VAPID_PRIVATE_KEY'),
    'subject'     => env('VAPID_SUBJECT', env('FRONTEND_URL', 'https://clodexit.com')),

    // Daily reminder slots, Asia/Kolkata.
    'timezone' => 'Asia/Kolkata',
    'slots' => [
        'morning' => [
            'at'    => '09:00',
            'title' => 'Good morning! Any expenses to add?',
            'body'  => "Add anything from yesterday you haven't entered yet, so your family's numbers stay accurate.",
        ],
        'night' => [
            'at'    => '22:00',
            'title' => "Time to log today's expenses",
            'body'  => 'Before you call it a day, add what you spent today. It only takes a minute.',
        ],
    ],
];
