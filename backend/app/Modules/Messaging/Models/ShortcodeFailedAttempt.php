<?php

namespace App\Modules\Messaging\Models;

use Illuminate\Database\Eloquent\Model;

class ShortcodeFailedAttempt extends Model
{
    protected $table = 'shortcode_failed_attempts';

    protected $fillable = [
        'msisdn',
        'shortcode',
        'offer_code',
        'offer_name',
        'charge_amount',
        'error_code',
        'description',
        'status',
        'request_id',
    ];

    protected $casts = [
        'charge_amount' => 'decimal:2',
    ];
}
