<?php

use App\Http\Controllers\Api\V1\FamilyRegistrationController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return redirect(env('FRONTEND_URL', 'https://clodexit.com'));
});

Route::get('/verify-email/{user}', [FamilyRegistrationController::class, 'verifyEmail'])
    ->name('verify.email')
    ->middleware('signed');
