<?php

use Illuminate\Support\Facades\Route;
use App\Modules\Messaging\Controllers\QuickSendController;
use App\Modules\Messaging\Controllers\CampaignController;
use App\Modules\Messaging\Controllers\ShortcodeController;
use App\Modules\Messaging\Controllers\SenderIDController;

// Super Admin-only diagnostic, maintenance & recovery routes (locked down via Sanctum + role.admin)
Route::middleware(['auth:sanctum', 'role.admin'])->group(function () {
    Route::get('/system/migrate', function () {
        try {
            \Illuminate\Support\Facades\Artisan::call('migrate', ['--force' => true]);
            return response()->json(['status' => 'SUCCESS', 'message' => 'Migrations ran successfully.', 'output' => \Illuminate\Support\Facades\Artisan::output()]);
        } catch (\Exception $e) {
            return response()->json(['error' => $e->getMessage()], 500);
        }
    });

    Route::get('/fix-sender-id', function() {
        \Illuminate\Support\Facades\DB::table('sender_ids')->update(['sender_id' => \Illuminate\Support\Facades\DB::raw('UPPER(sender_id)')]);
        return "All Sender IDs have been successfully updated to UPPERCASE! You can now go to Quick Send and use CASAMOKO.";
    });

    Route::get('/clear-cache', function() {
        $out = [];
        try { \Illuminate\Support\Facades\Artisan::call('optimize:clear'); $out[] = 'Laravel Cache Cleared'; } catch(\Exception $e) {}
        try { \Illuminate\Support\Facades\Artisan::call('queue:restart'); $out[] = 'Queue Restarted'; } catch(\Exception $e) {}
        if (function_exists('opcache_reset')) { opcache_reset(); $out[] = 'OPcache Reset'; }
        return implode(' | ', $out);
    });

Route::get('/force-base-cost', function(\Illuminate\Http\Request $request) {
    $cost = $request->query('cost', 1.2);
    
    // Seed a route if the table is completely empty
    if (\Illuminate\Support\Facades\DB::table('routes')->count() === 0) {
        // Ensure a carrier exists first to prevent foreign key errors
        $carrierId = \Illuminate\Support\Facades\DB::table('carriers')->value('id');
        if (!$carrierId) {
            $carrierId = \Illuminate\Support\Facades\DB::table('carriers')->insertGetId([
                'name' => 'Safaricom Direct',
                'binding_details' => json_encode(['host' => '192.168.1.1', 'port' => 2775]),
                'created_at' => now(),
                'updated_at' => now()
            ]);
        }

        \Illuminate\Support\Facades\DB::table('routes')->insert([
            'name' => 'Safaricom Direct',
            'carrier_id' => $carrierId,
            'cost_per_sms' => $cost,
            'tps_limit' => 100,
            'priority' => 1,
            'is_active' => true,
            'destination_network' => 'Safaricom',
            'bind_type' => 'TRANSCEIVER',
            'window_size' => 10,
            'created_at' => now(),
            'updated_at' => now()
        ]);
        return "Seeded Safaricom Direct route and set base cost to: " . $cost;
    }

    \Illuminate\Support\Facades\DB::table('routes')->update(['cost_per_sms' => $cost]);
    return "Force updated all existing routes in the database to a cost of: " . $cost;
});

Route::get('/debug-log', function() {
    $logFile = storage_path('logs/laravel.log');
    if (!file_exists($logFile)) return "No log file";
    $lines = file($logFile);
    return implode("", array_slice($lines, -100));
});

Route::get('/debug-cost', function() {
    $primaryRoute = \App\Modules\Messaging\Models\Route::where('is_active', true)->orderBy('priority', 'asc')->first();
    $currentBaseCost = $primaryRoute ? (float) $primaryRoute->cost_per_sms : 0.5000;
    return response()->json([
        'primary_route' => $primaryRoute,
        'calculated_cost' => $currentBaseCost
    ]);
});

Route::get('/check-logs', function() {
    return \App\Modules\Messaging\Models\MessageRecord::orderBy('id', 'desc')->take(5)->get();
});

Route::get('/debug-queue', function() {
    $record = \App\Modules\Messaging\Models\MessageRecord::where('status', 'QUEUED')->orderBy('id', 'asc')->first();
    if (!$record) return "No queued messages found.";
    
    try {
        // Run the gateway directly
        $gateway = new \App\Modules\Messaging\Services\Gateways\SafaricomSmsGateway();
        $rawResult = $gateway->send('CASAMOKO', $record->contact->msisdn ?? '254742765445', 'Test message bypass');

        // Force update the record directly so the user can finally see it on the dashboard
        $record->update([
            'status' => $rawResult['status'],
            'network_status_code' => $rawResult['error_code'] ?? 'SC0011'
        ]);

        return "Successfully Forced Update. New DB Status: " . $record->status . " | Raw Gateway Result: " . json_encode($rawResult);
    } catch (\Exception $e) {
        return "Gateway Failed with Error: " . $e->getMessage() . "\n" . $e->getTraceAsString();
    }
});

Route::get('/test-safaricom', function() {
    try {
        $gateway = new \App\Modules\Messaging\Services\Gateways\SafaricomSmsGateway();
        
        $reflection = new \ReflectionClass($gateway);
        
        $method = $reflection->getMethod('getJwtToken');
        $method->setAccessible(true);
        $token = $method->invoke($gateway);

        $cpIdProp = $reflection->getProperty('cpId');
        $cpIdProp->setAccessible(true);
        $cpId = $cpIdProp->getValue($gateway);

        // Attempt a test send using standard bulkSMS
        $sendResponse = null;
        try {
            $sendResponse = $gateway->send('CASAMOKO', '254742765445', 'Test message');
        } catch (\Exception $sendEx) {
            $sendResponse = $sendEx->getMessage();
        }

        // Attempt a raw connection to the other URL to see if it times out
        $altResponse = null;
        try {
            $altReq = \Illuminate\Support\Facades\Http::timeout(10)->withHeaders([
                'accept' => 'application/json',
                'X-Requested-With' => 'XMLHttpRequest',
                'X-Country' => 'KEN',
                'Content-Type' => 'application/json',
                'X-Authorization' => 'Bearer ' . $token
            ])->post('https://dsdp-apinb.safaricom.com/api/public/SDP/sendSMSRequest', []);
            $altResponse = $altReq->status() . ': ' . $altReq->body();
        } catch (\Exception $altEx) {
            $altResponse = $altEx->getMessage();
        }

        return response()->json([
            'success' => true,
            'token_received' => (bool)$token,
            'cpId_used' => $cpId,
            'cms_bulksms_test' => $sendResponse,
            'sdp_send_test' => $altResponse
        ]);
    } catch (\Exception $e) {
        return response()->json([
            'success' => false,
            'error' => $e->getMessage(),
            'trace' => $e->getTraceAsString()
        ]);
    }
});

Route::get('/debug-messages', function() {
    return response()->json(\App\Models\MessageRecord::orderBy('id', 'desc')->take(20)->get());
});

Route::get('/debug-jobs', function() {
    return response()->json(\Illuminate\Support\Facades\DB::table('jobs')->get());
});

Route::get('/process-queue', function () {
    try {
        $basePath = base_path();
        $cronCommand = "/usr/local/bin/php {$basePath}/artisan queue:work --stop-when-empty";
        
        // Attempt to run it directly
        \Illuminate\Support\Facades\Artisan::call('queue:work', ['--stop-when-empty' => true]);

        return response()->json([
            'success' => true,
            'message' => 'Queue worker executed!',
            'your_exact_cron_command' => $cronCommand,
            'server_path' => $basePath,
            'worker_output' => \Illuminate\Support\Facades\Artisan::output()
        ]);
    } catch (\Exception $e) {
        return response()->json([
            'success' => false,
            'error' => $e->getMessage()
        ]);
    }
});

Route::get('/debug-routes', function () {
    return \App\Modules\Messaging\Models\Route::all();
});

Route::get('/debug-logs', function () {
    $logFile = storage_path('logs/laravel.log');
    if (!file_exists($logFile)) {
        return response()->json(['error' => 'Log file not found']);
    }
    
    try {
        $fp = fopen($logFile, 'r');
        if (!$fp) return response()->json(['error' => 'Failed to open log file']);
        
        fseek($fp, 0, SEEK_END);
        $pos = ftell($fp);
        
        // Read last 20KB to ensure we catch recent errors
        $bytesToRead = min(20000, $pos);
        fseek($fp, -$bytesToRead, SEEK_END);
        $text = fread($fp, $bytesToRead);
        fclose($fp);
        
        return response()->json(['logs' => mb_convert_encoding($text, 'UTF-8', 'UTF-8')]);
    } catch (\Exception $e) {
        return response()->json(['error' => $e->getMessage()]);
    }
});
Route::get('/test-safaricom-gateway', function () {
    try {
        $gateway = app(\App\Modules\Messaging\Services\Gateways\SafaricomSmsGateway::class);
        $result = $gateway->send('CASAMOKO', '254700000000', 'Test Message from Automated Diagnostics');
        return response()->json([
            'success' => true,
            'status_reached' => true,
            'gateway_result' => $result
        ]);
    } catch (\Exception $e) {
        return response()->json([
            'success' => false,
            'status_reached' => false,
            'error_message' => $e->getMessage(),
            'error_trace' => $e->getTraceAsString()
        ]);
    }
});
}); // End Super Admin-only diagnostic & maintenance routes group

// Secure client and campaign messaging endpoints group
Route::middleware(['auth:sanctum', 'tenant.active', 'admin.password.expiry', 'role.client'])->group(function () {
    
    // Quick send (specific campaign managers or client admins)
    Route::post('/quick-send', [QuickSendController::class, 'quickSend'])
        ->middleware('role.sub:CLIENT_ADMIN,CAMPAIGN_MANAGER');

    // Campaigns (Section 5.3)
    Route::get('/campaigns', [CampaignController::class, 'index']);
    Route::post('/campaigns', [CampaignController::class, 'store']);
    Route::post('/campaigns/preview', [CampaignController::class, 'preview']);
    Route::delete('/campaigns/{id}', [CampaignController::class, 'destroy']);

    // Templates
    Route::get('/templates', [\App\Modules\Messaging\Controllers\TemplateController::class, 'index']);
    Route::post('/templates', [\App\Modules\Messaging\Controllers\TemplateController::class, 'store']);
    Route::delete('/templates/{id}', [\App\Modules\Messaging\Controllers\TemplateController::class, 'destroy']);

    Route::post('/campaigns/{id}/action', [CampaignController::class, 'action']);
    Route::post('/campaigns/{id}/approve', [CampaignController::class, 'approve']);
    Route::post('/campaigns/{id}/duplicate', [CampaignController::class, 'duplicate']);
    Route::get('/campaigns/{id}/logs', [CampaignController::class, 'logs']);

    // Shortcodes (Section 5.4)
    Route::get('/shortcodes', [ShortcodeController::class, 'listShortcodes']);
    Route::get('/shortcodes/keywords', [ShortcodeController::class, 'listKeywords']);
    Route::post('/shortcodes/keywords', [ShortcodeController::class, 'storeKeyword']);
    Route::delete('/shortcodes/keywords/{id}', [ShortcodeController::class, 'deleteKeyword']);
    Route::get('/shortcodes/mo-logs', [ShortcodeController::class, 'listMoLogs']);
    Route::get('/shortcodes/threads', [ShortcodeController::class, 'getThreadedConversations']);
    Route::post('/shortcodes/read', [ShortcodeController::class, 'markThreadAsRead']);
    Route::post('/shortcodes/reply', [ShortcodeController::class, 'replyToThread']);
    Route::delete('/shortcodes/messages', [ShortcodeController::class, 'deleteMessage']);
    Route::post('/shortcodes/messages/archive', [ShortcodeController::class, 'archiveMessage']);
    Route::post('/shortcodes/messages/bulk-action', [ShortcodeController::class, 'bulkActionMessages']);
    Route::post('/shortcodes/threads/manage', [ShortcodeController::class, 'manageThread']);
    Route::get('/shortcodes/income', [ShortcodeController::class, 'incomeSummary']);
    Route::post('/shortcodes/income/settings', [ShortcodeController::class, 'saveIncomeSettings']);

    // Sender IDs (Section 5.5)
    Route::get('/sender-ids', [SenderIDController::class, 'index']);
    Route::post('/sender-ids', [SenderIDController::class, 'store']);
    Route::post('/sender-ids/{id}/fallback', [SenderIDController::class, 'setFallback']);

    // Global Reports
    Route::get('/client/reports/logs', [\App\Modules\Messaging\Controllers\ReportsController::class, 'getLogs']);
    Route::get('/client/reports/export', [\App\Modules\Messaging\Controllers\ReportsController::class, 'exportCsv']);

    // Analytics Dashboard
    Route::get('/analytics', [\App\Modules\Messaging\Controllers\AnalyticsController::class, 'index']);
    Route::get('/export/campaign/{id}/logs', [\App\Modules\Finance\Controllers\ExportController::class, 'exportCampaignLogs']);
});

// Public DLR & MO webhooks called by Safaricom DSDP & carrier networks
Route::match(['get', 'post'], '/dlr-webhook', [\App\Modules\Messaging\Controllers\DlrWebhookController::class, 'handle']);
Route::match(['get', 'post'], '/messaging/dlr-webhook', [\App\Modules\Messaging\Controllers\DlrWebhookController::class, 'handle']);
Route::match(['get', 'post'], '/shortcode/dr', [\App\Modules\Messaging\Controllers\DlrWebhookController::class, 'handle']);
Route::match(['get', 'post'], '/v1/shortcode/dr', [\App\Modules\Messaging\Controllers\DlrWebhookController::class, 'handle']);
Route::match(['get', 'post'], '/inbound-webhook', [\App\Modules\Messaging\Controllers\InboundWebhookController::class, 'handle']);

Route::match(['get', 'post'], '/mo-webhook', [\App\Modules\Messaging\Controllers\ShortcodeController::class, 'handleSafaricomMO']);
Route::match(['get', 'post'], '/shortcode/mo', [\App\Modules\Messaging\Controllers\ShortcodeController::class, 'handleSafaricomMO']);
Route::match(['get', 'post'], '/v1/shortcode/mo', [\App\Modules\Messaging\Controllers\ShortcodeController::class, 'handleSafaricomMO']);

// Dedicated Safaricom DSDP UAT Sandbox Webhook Endpoints (Supports both GET & POST for /api/shortcode/... and /api/v1/shortcode/...)
Route::match(['get', 'post'], '/shortcode/uat/mo', [\App\Modules\Messaging\Controllers\ShortcodeController::class, 'handleSafaricomUATMO']);
Route::match(['get', 'post'], '/v1/shortcode/uat/mo', [\App\Modules\Messaging\Controllers\ShortcodeController::class, 'handleSafaricomUATMO']);

Route::match(['get', 'post'], '/shortcode/uat/dr', [\App\Modules\Messaging\Controllers\DlrWebhookController::class, 'handleUATDR']);
Route::match(['get', 'post'], '/v1/shortcode/uat/dr', [\App\Modules\Messaging\Controllers\DlrWebhookController::class, 'handleUATDR']);

Route::get('/shortcode/uat/logs', [\App\Modules\Messaging\Controllers\ShortcodeController::class, 'getUatLogs']);
Route::get('/v1/shortcode/uat/logs', [\App\Modules\Messaging\Controllers\ShortcodeController::class, 'getUatLogs']);

Route::match(['get', 'post'], '/shortcode/uat/trigger-payment', [\App\Modules\Messaging\Controllers\ShortcodeController::class, 'triggerPaymentRequest']);
Route::match(['get', 'post'], '/v1/shortcode/uat/trigger-payment', [\App\Modules\Messaging\Controllers\ShortcodeController::class, 'triggerPaymentRequest']);

// Production Safaricom DSDP Payment Request Endpoints (Section 2.7 Payment)
Route::match(['get', 'post'], '/shortcode/payment', [\App\Modules\Messaging\Controllers\ShortcodeController::class, 'triggerPaymentRequest']);
Route::match(['get', 'post'], '/v1/shortcode/payment', [\App\Modules\Messaging\Controllers\ShortcodeController::class, 'triggerPaymentRequest']);

// Super Admin-only system recovery, audit & architecture routes (locked down via Sanctum + role.admin)
Route::middleware(['auth:sanctum', 'role.admin'])->group(function () {
Route::get('/system/debug-messages', function() {
    return \App\Modules\Messaging\Models\IncomingMessage::orderBy('id', 'desc')->take(5)->get();
});

// One-time idempotent recovery of missed Safaricom MO messages from laravel.log
Route::get('/system/recover-mo-from-logs', function (\Illuminate\Http\Request $request) {

    $logFile = storage_path('logs/laravel.log');
    if (!file_exists($logFile)) {
        return response()->json(['status' => 'EMPTY', 'message' => 'laravel.log not found']);
    }

    $shortcodes = \App\Modules\Messaging\Models\Shortcode::where('shortcode', '20606')->get();
    if ($shortcodes->isEmpty()) {
        $shortcodes = \App\Modules\Messaging\Models\Shortcode::take(5)->get();
    }
    if ($shortcodes->isEmpty()) {
        return response()->json(['error' => 'NO_SHORTCODE_REGISTERED'], 404);
    }
    $shortcodeIds = $shortcodes->pluck('id');
    $defaultShortcode = $shortcodes->first();
    $wildcardKeyword = \App\Modules\Messaging\Models\Keyword::whereIn('shortcode_id', $shortcodeIds)
        ->where('keyword', '*')
        ->first();

    $recovered = [];
    $skippedDuplicates = 0;
    $scannedWebhooks = 0;

    $fp = fopen($logFile, 'r');
    if (!$fp) {
        return response()->json(['error' => 'UNABLE_TO_READ_LOG'], 500);
    }

    while (($line = fgets($fp)) !== false) {
        if (!str_contains($line, 'Safaricom DSDP Webhook Received:')) {
            continue;
        }
        $scannedWebhooks++;

        $logTimestamp = null;
        if (preg_match('/^\[(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})\]/', $line, $tsMatch)) {
            $logTimestamp = $tsMatch[1];
        }

        $jsonStart = strpos($line, '{');
        if ($jsonStart === false) {
            continue;
        }
        $payload = json_decode(substr($line, $jsonStart), true);
        if (!is_array($payload)) {
            continue;
        }

        $msisdn = null;
        $messageText = null;
        $linkId = null;
        $payloadType = null;

        $data = $payload['requestParam']['data'] ?? [];
        foreach ($data as $item) {
            if (!isset($item['name']) || !isset($item['value'])) continue;
            $name = strtoupper($item['name']);
            $val = $item['value'];
            if ($name === 'MSISDN') {
                $msisdn = $val;
            } elseif (in_array($name, ['USER_DATA', 'SMS', 'CONTENT', 'MESSAGE'])) {
                $messageText = $val;
            } elseif ($name === 'LINKID') {
                $linkId = $val;
            } elseif ($name === 'TYPE') {
                $payloadType = strtoupper((string) $val);
            }
        }

        if ($payloadType === 'PAYMENT' || !$msisdn || trim((string) $messageText) === '') {
            continue;
        }

        $cleanMsisdn = preg_replace('/[^0-9]/', '', (string) $msisdn);
        if (str_starts_with($cleanMsisdn, '0')) {
            $cleanMsisdn = '254' . substr($cleanMsisdn, 1);
        }
        $messageText = trim((string) $messageText);
        $msisdnHash = \App\Modules\Contacts\Models\Contact::hashMsisdn($cleanMsisdn);

        // Deduplicate by link_id or (msisdn + message + timestamp)
        $existsQuery = \App\Modules\Messaging\Models\IncomingMessage::query();
        if ($linkId) {
            $exists = $existsQuery->where('link_id', $linkId)->exists();
        } else {
            $exists = $existsQuery->where('msisdn', $cleanMsisdn)
                ->where('message', $messageText)
                ->when($logTimestamp, fn($q) => $q->where('created_at', $logTimestamp))
                ->exists();
        }
        if ($exists) {
            $skippedDuplicates++;
            continue;
        }

        $words = explode(' ', $messageText);
        $firstWord = strtoupper($words[0]);
        $matchedKeyword = \App\Modules\Messaging\Models\Keyword::whereIn('shortcode_id', $shortcodeIds)
            ->whereRaw('UPPER(keyword) = ?', [$firstWord])
            ->first() ?? $wildcardKeyword;

        $targetShortcode = ($matchedKeyword && $matchedKeyword->shortcode) ? $matchedKeyword->shortcode : $defaultShortcode;
        $clientAccountId = ($matchedKeyword && $matchedKeyword->client_account_id)
            ? $matchedKeyword->client_account_id
            : ($targetShortcode->client_account_id ?: (\App\Modules\Accounts\Models\ClientAccount::value('id') ?? 1));

        $ts = $logTimestamp ? \Carbon\Carbon::parse($logTimestamp) : now();

        $msg = new \App\Modules\Messaging\Models\IncomingMessage([
            'shortcode_id' => $targetShortcode->id,
            'keyword_id' => $matchedKeyword ? $matchedKeyword->id : null,
            'client_account_id' => $clientAccountId,
            'msisdn' => $cleanMsisdn,
            'msisdn_hash' => $msisdnHash,
            'message' => $messageText,
            'link_id' => $linkId,
            'is_read' => false,
            'is_archived' => false,
            'is_deleted' => false,
        ]);
        $msg->created_at = $ts;
        $msg->updated_at = $ts;
        $msg->save();

        $recovered[] = [
            'id' => $msg->id,
            'msisdn' => $cleanMsisdn,
            'message' => $messageText,
            'timestamp' => $ts->toDateTimeString(),
        ];
    }

    fclose($fp);

    return response()->json([
        'status' => 'SUCCESS',
        'scanned_webhook_lines' => $scannedWebhooks,
        'recovered_count' => count($recovered),
        'skipped_duplicates' => $skippedDuplicates,
        'recovered_preview' => array_slice($recovered, -20),
    ]);
});

// Export 100% of blocked low-airtime (ErrorCode 4012 / Insufficient Funds) MO callbacks from entire laravel.log
Route::get('/system/export-blocked-mo', function (\Illuminate\Http\Request $request) {

    $logFile = storage_path('logs/laravel.log');
    if (!file_exists($logFile)) {
        return response()->json(['status' => 'EMPTY', 'message' => 'laravel.log not found']);
    }

    $fp = fopen($logFile, 'r');
    if (!$fp) {
        return response()->json(['error' => 'UNABLE_TO_READ_LOG'], 500);
    }

    $rows = [];
    $uniqueMsisdns = [];

    while (($line = fgets($fp)) !== false) {
        if (strpos($line, 'Insufficient Funds') === false && strpos($line, '4012') === false) {
            continue;
        }
        if (!str_contains($line, 'Safaricom DSDP Webhook Received:')) {
            continue;
        }

        $utcTs = '';
        $eatTs = '';
        if (preg_match('/^\[(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})\]/', $line, $tm)) {
            $utcTs = $tm[1];
            try {
                $eatTs = \Carbon\Carbon::createFromFormat('Y-m-d H:i:s', $utcTs, 'UTC')
                    ->setTimezone('Africa/Nairobi')
                    ->format('Y-m-d H:i:s');
            } catch (\Throwable $e) {
                $eatTs = $utcTs;
            }
        }

        $pos = strpos($line, '{');
        $payload = $pos !== false ? json_decode(substr($line, $pos), true) : [];
        if (!is_array($payload)) {
            continue;
        }

        $map = [];
        foreach ($payload['requestParam']['data'] ?? [] as $d) {
            if (isset($d['name']) && isset($d['value'])) {
                $map[$d['name']] = $d['value'];
            }
        }

        $msisdn = (string) ($map['Msisdn'] ?? 'N/A');
        if ($msisdn !== 'N/A') {
            $uniqueMsisdns[$msisdn] = ($uniqueMsisdns[$msisdn] ?? 0) + 1;
        }

        $rows[] = [
            'timestamp_eat' => $eatTs,
            'timestamp_utc' => $utcTs,
            'msisdn' => $msisdn,
            'offer_code' => (string) ($map['OfferCode'] ?? ''),
            'offer_name' => (string) ($map['OfferName'] ?? ''),
            'charge_amount' => (string) ($map['ChargeAmount'] ?? '1.5'),
            'error_code' => (string) ($map['ErrorCode'] ?? '4012'),
            'description' => (string) ($map['Description'] ?? 'Charging: Insufficient Funds'),
            'request_id' => (string) ($payload['requestId'] ?? ''),
        ];
    }

    fclose($fp);

    if (strtolower((string) $request->query('format', 'csv')) === 'json') {
        arsort($uniqueMsisdns);
        return response()->json([
            'status' => 'SUCCESS',
            'total_blocked' => count($rows),
            'unique_numbers_count' => count($uniqueMsisdns),
            'top_repeat_numbers' => array_slice($uniqueMsisdns, 0, 25, true),
            'records' => $rows,
        ]);
    }

    $filename = 'blocked_mo_insufficient_funds_' . date('Y-m-d') . '.csv';
    return response()->streamDownload(function () use ($rows) {
        $out = fopen('php://output', 'w');
        fputcsv($out, ['#', 'Timestamp_EAT', 'Timestamp_UTC', 'MSISDN', 'OfferCode', 'OfferName', 'ChargeAmount_KES', 'ErrorCode', 'Description', 'RequestId']);
        foreach ($rows as $idx => $r) {
            fputcsv($out, [
                $idx + 1,
                $r['timestamp_eat'],
                $r['timestamp_utc'],
                $r['msisdn'],
                $r['offer_code'],
                $r['offer_name'],
                $r['charge_amount'],
                $r['error_code'],
                $r['description'],
                $r['request_id'],
            ]);
        }
        fclose($out);
    }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
});

// Architecture Upgrade Route (Run once)
Route::get('/system/setup-radio-architecture', function() {
    $shortcode = \App\Modules\Messaging\Models\Shortcode::where('shortcode', '20606')->first();
    if ($shortcode) {
        $shortcode->update(['client_account_id' => null, 'is_dedicated' => false]);
    }
    $admin = \App\Modules\Accounts\Models\User::first();
    if ($admin) {
        $admin->update(['role_tier' => 'SUPER_ADMIN']);
    }
    return response()->json(['message' => 'System architecture upgraded to Option 2 successfully! 20606 is now Shared and you are now SUPER_ADMIN.']);
});
}); // End Super Admin-only system recovery & architecture routes group

// Developer API Endpoints
Route::middleware(['auth.api_key'])->prefix('v1')->group(function () {
    Route::post('/sms/send', [\App\Modules\Messaging\Controllers\ApiController::class, 'sendSms']);
});

// System Supervisor (Admin) Messaging Route Management
Route::middleware(['auth:sanctum', 'tenant.active', 'admin.password.expiry', 'role.admin'])
    ->prefix('messaging')
    ->group(function () {
        Route::get('/admin/routes', [\App\Modules\Messaging\Controllers\RouteController::class, 'index']);
        Route::get('/admin/routes/balance', [\App\Modules\Messaging\Controllers\RouteController::class, 'getGatewayBalance']);
        Route::put('/admin/routes/{id}', [\App\Modules\Messaging\Controllers\RouteController::class, 'update']);
        Route::post('/admin/routes/{id}/test', [\App\Modules\Messaging\Controllers\RouteController::class, 'test']);

        // SUPER_ADMIN ONLY: Isolated Blocked / Failed MO Charging Audit
        Route::get('/admin/income', [\App\Modules\Messaging\Controllers\ShortcodeController::class, 'incomeSummary']);
        Route::post('/admin/income/settings', [\App\Modules\Messaging\Controllers\ShortcodeController::class, 'saveIncomeSettings']);
        Route::get('/admin/failed-mo', [\App\Modules\Messaging\Controllers\ShortcodeController::class, 'adminListFailedAttempts']);
        Route::post('/admin/failed-mo/backfill', [\App\Modules\Messaging\Controllers\ShortcodeController::class, 'adminBackfillFailedAttempts']);
        Route::get('/admin/failed-mo/export', [\App\Modules\Messaging\Controllers\ShortcodeController::class, 'adminExportFailedAttempts']);
});


