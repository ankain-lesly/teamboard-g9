<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return view('welcome');
});

/**
 * Visual email browser preview route (local/testing inspection)
 */
Route::get('/mail-preview/{type}', function (string $type) {
 
});

/**
 * Public test email dispatch endpoint
 */
Route::match(['get', 'post'], '/test-email', function (Request $request) {
    
});
