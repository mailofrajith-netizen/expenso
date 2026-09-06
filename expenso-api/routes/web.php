<?php

use App\Http\Controllers\Api\V1\FamilyRegistrationController;
use App\Models\User;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

Route::get('/verify-email/{user}', [FamilyRegistrationController::class, 'verifyEmail'])
    ->name('verify.email')
    ->middleware('signed');
