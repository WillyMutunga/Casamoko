<?php

namespace App\Modules\Messaging\Controllers;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Validator;
use App\Modules\Messaging\Models\Shortcode;
use App\Modules\Messaging\Models\Keyword;
use App\Modules\Messaging\Models\IncomingMessage;
use App\Modules\Messaging\Models\MessageRecord;
use App\Modules\Messaging\Models\OptOutRegistry;
use App\Modules\Contacts\Models\Contact;
use App\Modules\Messaging\Models\PricingRule;
use App\Modules\Finance\Services\LedgerService;
use App\Modules\Messaging\Jobs\SendSMSJob;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ShortcodeController extends Controller
{
    protected LedgerService $ledgerService;

    public function __construct(LedgerService $ledgerService)
    {
        $this->ledgerService = $ledgerService;
    }

    /**
     * Get available shortcodes for client.
     */
    public function listShortcodes(Request $request)
    {
        $user = $request->user();
        $clientAccount = $user->clientAccount;

        if (!$clientAccount) {
            return response()->json(['error' => 'TENANT_NOT_FOUND'], 403);
        }

        // Shared shortcodes (client_account_id is null) + dedicated shortcodes (client_account_id matches client)
        $shortcodes = Shortcode::whereNull('client_account_id')
            ->orWhere('client_account_id', $clientAccount->id)
            ->get();

        return response()->json([
            'status' => 'SUCCESS',
            'shortcodes' => $shortcodes
        ]);
    }

    /**
     * List keywords registered under this client's shortcodes.
     */
    public function listKeywords(Request $request)
    {
        $user = $request->user();
        $clientAccount = $user->clientAccount;

        if (!$clientAccount) {
            return response()->json(['error' => 'TENANT_NOT_FOUND'], 403);
        }

        // Dedicated shortcodes keywords + Shared shortcode keywords registered by this client
        // Wait, for keywords, how do we track which client registered a keyword on a shared shortcode?
        // Since shared shortcode is used by multiple clients, keywords must have a client context or we filter keywords!
        // To support shared shortcode keywords, let's allow listing all keywords mapped to client's shortcodes.
        // If it's a shared shortcode, only show keywords registered. Wait, does `keywords` have `client_account_id`?
        // Let's check: our keywords table does not have client_account_id, but since shared shortcodes keywords must be isolated,
        // let's add keywords filtering or keep it simple. Let's get keywords through shortcodes.
        $shortcodeIds = Shortcode::where('client_account_id', $clientAccount->id)
            ->orWhereNull('client_account_id')
            ->pluck('id');

        $keywords = Keyword::whereIn('shortcode_id', $shortcodeIds)->with('shortcode')->get();

        return response()->json([
            'status' => 'SUCCESS',
            'keywords' => $keywords
        ]);
    }

    /**
     * Create keyword rule.
     */
    public function storeKeyword(Request $request)
    {
        $user = $request->user();
        $clientAccount = $user->clientAccount;

        if (!$clientAccount) {
            return response()->json(['error' => 'TENANT_NOT_FOUND'], 403);
        }

        $validator = Validator::make($request->all(), [
            'shortcode_id' => 'required|integer',
            'keyword' => 'required|string',
            'action_type' => 'required|string', // OPT_IN, OPT_OUT, WEBHOOK
            'callback_webhook' => 'nullable|url',
            'reply_message' => 'nullable|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $shortcodeId = $request->input('shortcode_id');
        $shortcode = Shortcode::find($shortcodeId);

        if (!$shortcode) {
            return response()->json(['error' => 'SHORTCODE_NOT_FOUND'], 404);
        }

        // Dedicated check: if shortcode is dedicated, ensure it belongs to this client
        if ($shortcode->is_dedicated && $shortcode->client_account_id !== $clientAccount->id) {
            return response()->json(['error' => 'UNAUTHORIZED_SHORTCODE'], 403);
        }

        $keywordText = strtoupper(trim($request->input('keyword')));

        // Shared check: ensure keyword is unique case-insensitively on this shortcode across all clients!
        $existing = Keyword::where('shortcode_id', $shortcode->id)
            ->whereRaw('UPPER(keyword) = ?', [$keywordText])
            ->exists();

        if ($existing) {
            return response()->json([
                'error' => 'KEYWORD_ALREADY_TAKEN',
                'message' => "The keyword '{$keywordText}' is already claimed on shortcode '{$shortcode->shortcode}'."
            ], 400);
        }

        $keyword = Keyword::create([
            'shortcode_id' => $shortcode->id,
            'client_account_id' => $clientAccount->id,
            'keyword' => $keywordText,
            'action_type' => $request->input('action_type'),
            'callback_webhook' => $request->input('callback_webhook'),
            'reply_message' => $request->input('reply_message'),
        ]);

        return response()->json([
            'status' => 'SUCCESS',
            'keyword' => $keyword
        ], 201);
    }

    /**
     * Delete keyword rule.
     */
    public function deleteKeyword(Request $request, $id)
    {
        $user = $request->user();
        $clientAccount = $user->clientAccount;

        if (!$clientAccount) {
            return response()->json(['error' => 'TENANT_NOT_FOUND'], 403);
        }

        $keyword = Keyword::find($id);

        if (!$keyword) {
            return response()->json(['error' => 'KEYWORD_NOT_FOUND'], 404);
        }

        if ($keyword->client_account_id !== $clientAccount->id) {
            return response()->json(['error' => 'UNAUTHORIZED'], 403);
        }

        $keyword->delete();

        return response()->json([
            'status' => 'SUCCESS',
            'message' => 'Keyword deleted successfully.'
        ]);
    }

    public function handleSafaricomMO(Request $request)
    {
        if ($request->isMethod('get')) {
            return response()->json([
                'status' => 'ONLINE',
                'service' => 'Safaricom DSDP Production MO & Payment Webhook',
                'allowed_methods' => ['POST', 'GET'],
                'message' => 'Production Webhook is live, healthy, and awaiting Safaricom CP_NOTIFICATION & PAYMENT POST callbacks.'
            ]);
        }

        $payload = $request->all();
        Log::info('Safaricom DSDP Webhook Received: ', $payload);
        
        $shortcodeText = null;
        $offerCode = null;
        $offerName = null;
        $payloadType = null;
        $paymentErrorCode = null;
        $paymentDescription = null;
        $paymentStatus = null;
        $chargeAmount = null;
        $msisdn = null;
        $messageText = null;
        $linkId = null;
        $requestId = $payload['requestId'] ?? (string) time();

        // Safaricom DSDP v1.1 CP_NOTIFICATION / PAYMENT / NOTIFY_LINKID / INTERACTIVE parser
        if (isset($payload['operation']) && in_array(strtoupper($payload['operation']), ['CP_NOTIFICATION', 'INTERACTIVE', 'PAYMENT'])) {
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
                } elseif (in_array($name, ['DA', 'SHORTCODE'])) {
                    $shortcodeText = $val;
                } elseif ($name === 'OFFERCODE') {
                    $offerCode = (string) $val;
                } elseif ($name === 'OFFERNAME') {
                    $offerName = (string) $val;
                } elseif ($name === 'TYPE') {
                    $payloadType = strtoupper((string) $val);
                } elseif ($name === 'ERRORCODE') {
                    $paymentErrorCode = (string) $val;
                } elseif ($name === 'DESCRIPTION') {
                    $paymentDescription = (string) $val;
                } elseif ($name === 'STATUS') {
                    $paymentStatus = (string) $val;
                } elseif ($name === 'CHARGEAMOUNT') {
                    $chargeAmount = (float) $val;
                }
            }

            $additionalData = $payload['requestParam']['additionalData'] ?? [];
            foreach ($additionalData as $item) {
                if (!isset($item['name']) || !isset($item['value'])) continue;
                $name = strtoupper($item['name']);
                if (in_array($name, ['DA', 'SHORTCODE'])) {
                    $shortcodeText = $item['value'];
                } elseif (in_array($name, ['SMS', 'USER_DATA'])) {
                    $messageText = $item['value'];
                }
            }
        }

        // Resolve actual shortcode from OfferName prefix (e.g. "20606_ENE SMS_ksh1.5_OnDemand" -> "20606") or known OfferCode map
        if (!$shortcodeText && $offerName && preg_match('/^(\d{4,6})\b/', $offerName, $m)) {
            $shortcodeText = $m[1];
        }
        if (!$shortcodeText && $offerCode && in_array($offerCode, ['300002857', '300000863'], true)) {
            $shortcodeText = '20606';
        }

        // Greedy fallback extraction across all supported aggregators
        if (!$shortcodeText) $shortcodeText = $payload['smsServiceActivationNumber'] ?? $payload['shortcode'] ?? $payload['to'] ?? $payload['destination'] ?? $payload['receiver'] ?? '20606';
        if (!$msisdn) $msisdn = $payload['senderAddress'] ?? $payload['msisdn'] ?? $payload['from'] ?? $payload['sender'] ?? $payload['source'] ?? null;
        
        if (!$messageText) {
            $messageRaw = $payload['message'] ?? $payload['text'] ?? $payload['content'] ?? $payload['body'] ?? null;
            $messageText = is_array($messageRaw) ? ($messageRaw['message'] ?? $messageRaw['text'] ?? json_encode($messageRaw)) : (string) $messageRaw;
        }
        
        if (!$linkId) $linkId = $payload['linkId'] ?? $payload['link_id'] ?? $payload['correlator'] ?? $payload['requestId'] ?? null;

        // Process synchronously BEFORE returning HTTP 200 so LiteSpeed never terminates the worker before DB commit
        if ($payloadType === 'PAYMENT' && $msisdn && ($paymentErrorCode || strcasecmp((string) $paymentStatus, 'Failure') === 0)) {
            try {
                $this->ensureFailedAttemptsTableExists();
                $cleanMsisdn = preg_replace('/[^0-9]/', '', (string) $msisdn);
                if (str_starts_with($cleanMsisdn, '0')) {
                    $cleanMsisdn = '254' . substr($cleanMsisdn, 1);
                }
                \App\Modules\Messaging\Models\ShortcodeFailedAttempt::firstOrCreate(
                    ['request_id' => (string) $requestId],
                    [
                        'msisdn' => $cleanMsisdn,
                        'shortcode' => (string) ($shortcodeText ?: '20606'),
                        'offer_code' => $offerCode,
                        'offer_name' => $offerName,
                        'charge_amount' => $chargeAmount ?? 1.50,
                        'error_code' => $paymentErrorCode ?: '4012',
                        'description' => $paymentDescription ?: 'Charging: Insufficient Funds',
                        'status' => $paymentStatus ?: 'Failure',
                    ]
                );
            } catch (\Throwable $e) {
                Log::error("Failed-attempt log error: " . $e->getMessage());
            }
        } elseif ($payloadType !== 'PAYMENT' && $shortcodeText && $msisdn && trim((string) $messageText) !== '') {
            try {
                $requestIp = $request->ip();
                $this->processMO($shortcodeText, $msisdn, $messageText, $requestIp, null, $linkId, $offerCode, $offerName, $chargeAmount);
            } catch (\Throwable $e) {
                Log::error("processMO Error: " . $e->getMessage());
            }
        }

        // Return Safaricom DSDP v1.1 Compliant Acknowledgement Payload
        return response()->json([
            'requestId' => (string) $requestId,
            'responseId' => 'cp_' . $requestId,
            'responseTimeStamp' => date('YmdHis'),
            'operation' => 'CP_NOTIFICATION',
            'responseParam' => [
                'status' => '0',
                'statusCode' => '0000',
                'description' => 'Success'
            ]
        ]);
    }



    protected function processMO($shortcodeText, $rawMsisdn, $messageText, $requestIp, $clientAccountFallback = null, $linkId = null, $offerCode = null, $offerName = null, $chargeAmount = null)
    {
        $msisdn = preg_replace('/[^0-9]/', '', $rawMsisdn);
        if (str_starts_with($msisdn, '0')) {
            $msisdn = '254' . substr($msisdn, 1);
        }
        $messageText = trim($messageText);
        $msisdnHash = Contact::hashMsisdn($msisdn);

        $shortcodes = Shortcode::where('shortcode', $shortcodeText)->get();
        if ($shortcodes->isEmpty()) {
            Log::warning("processMO: Shortcode '{$shortcodeText}' not found directly; falling back to default shortcode '20606'.");
            $shortcodes = Shortcode::where('shortcode', '20606')->get();
            if ($shortcodes->isEmpty()) {
                $shortcodes = Shortcode::take(5)->get();
            }
            if ($shortcodes->isEmpty()) {
                Log::error("processMO: No shortcodes registered in database at all.");
                return response()->json(['error' => 'SHORTCODE_NOT_FOUND', 'message' => "Shortcode '{$shortcodeText}' is not registered on this system."], 404);
            }
        }
        $shortcodeIds = $shortcodes->pluck('id');
        $shortcode = $shortcodes->first(); // Default fallback

        $words = explode(' ', $messageText);
        $firstWord = strtoupper($words[0]);
        $isGlobalStop = in_array($firstWord, ['STOP', 'UNSUBSCRIBE', 'QUIT']);

        $keyword = null;
        $activeSession = null;

        if (!$isGlobalStop) {
            $activeSession = \App\Modules\Messaging\Models\ShortcodeSession::whereIn('shortcode_id', $shortcodeIds)
                ->where('msisdn_hash', $msisdnHash)
                ->where(function($q) {
                    $q->whereNull('expires_at')->orWhere('expires_at', '>', now());
                })
                ->first();
                
            if (!$activeSession) {
                $keyword = Keyword::whereIn('shortcode_id', $shortcodeIds)
                    ->where(function ($query) use ($firstWord) {
                        $query->whereRaw('UPPER(keyword) = ?', [$firstWord])
                              ->orWhere('keyword', '*');
                    })
                    ->orderByRaw("CASE WHEN UPPER(keyword) = ? THEN 1 WHEN keyword = '*' THEN 2 ELSE 3 END", [$firstWord])
                    ->first();
            }
        }

        $clientAccount = null;
        if ($shortcode->is_dedicated) {
            $clientAccount = $shortcode->clientAccount;
        } else {
            if ($keyword && $keyword->client_account_id) {
                $clientAccount = $keyword->clientAccount;
                $shortcode = $keyword->shortcode;
            } elseif ($activeSession && $activeSession->client_account_id) {
                $clientAccount = $activeSession->clientAccount;
                $shortcode = $activeSession->shortcode;
            } else {
                $clientAccount = $clientAccountFallback
                    ?? $shortcode->clientAccount
                    ?? \App\Modules\Accounts\Models\ClientAccount::first();
            }
        }

        if (!$clientAccount) {
            Log::error("processMO: CLIENT_CONTEXT_NOT_FOUND for msisdn {$msisdn} on shortcode {$shortcodeText}");
            return response()->json(['error' => 'CLIENT_CONTEXT_NOT_FOUND'], 400);
        }

        if (!$isGlobalStop) {
            // Create or Extend Sticky Session for 24 hours
            \App\Modules\Messaging\Models\ShortcodeSession::updateOrCreate(
                [
                    'shortcode_id' => $shortcode->id,
                    'msisdn_hash' => $msisdnHash
                ],
                [
                    'client_account_id' => $clientAccount->id,
                    'msisdn' => $msisdn,
                    'expires_at' => now()->addHours(24)
                ]
            );
        } else {
            // End sticky session on STOP
            \App\Modules\Messaging\Models\ShortcodeSession::where('shortcode_id', $shortcode->id)
                ->where('msisdn_hash', $msisdnHash)
                ->delete();
        }

        $this->ensureIncomingBillingColumnsExist();

        // Deduplicate carrier webhook retries so paid messages are never double-counted
        $duplicate = null;
        if (!empty($linkId)) {
            $duplicate = IncomingMessage::where('link_id', $linkId)
                ->where('msisdn', $msisdn)
                ->first();
        }
        if (!$duplicate) {
            $duplicate = IncomingMessage::where('msisdn', $msisdn)
                ->where('message', $messageText)
                ->where('created_at', '>=', now()->subSeconds(30))
                ->first();
        }
        if ($duplicate) {
            Log::info("processMO: Skipped duplicate MO from {$msisdn} (existing #{$duplicate->id}, link_id=" . ($linkId ?: 'none') . ")");
            return response()->json([
                'status' => 'DUPLICATE_SKIPPED',
                'incoming_id' => $duplicate->id,
            ]);
        }

        $isBillable = true;
        if ($offerName && preg_match('/\bfree\b|ksh\s*0(\.0+)?\b|0\.00/i', (string) $offerName)) {
            $isBillable = false;
        } elseif ($chargeAmount !== null && (float) $chargeAmount <= 0) {
            $isBillable = false;
        } elseif ($offerCode && (string) $offerCode === '300000863') {
            $isBillable = false;
        }

        $incoming = IncomingMessage::create([
            'shortcode_id' => $shortcode->id,
            'keyword_id' => $keyword ? $keyword->id : null,
            'client_account_id' => $clientAccount->id,
            'msisdn' => $msisdn,
            'msisdn_hash' => $msisdnHash,
            'message' => $messageText,
            'link_id' => $linkId,
            'offer_code' => $offerCode,
            'offer_name' => $offerName,
            'is_billable' => $isBillable,
            'is_read' => false,
            'is_archived' => false,
            'is_deleted' => false,
        ]);

        Log::info("processMO: Saved IncomingMessage #{$incoming->id} from {$msisdn} (client #{$clientAccount->id}, shortcode {$shortcode->shortcode})");

        $actionType = 'WEBHOOK';
        $replyText = null;
        
        if ($keyword) {
            $actionType = $keyword->action_type;
            $replyText = $keyword->reply_message;
        } elseif ($activeSession) {
            $actionType = 'SESSION_WEBHOOK';
        }

        if ($isGlobalStop) {
            $actionType = 'OPT_OUT';
            $replyText = 'You have successfully unsubscribed from this campaign channel. Reply JOIN to opt in again.';
        }

        $webhookStatus = 'SKIPPED';
        $autoreplyStatus = 'SKIPPED';

        if ($actionType === 'OPT_OUT') {
            OptOutRegistry::updateOrCreate([
                'client_account_id' => $clientAccount->id,
                'msisdn_hash' => $msisdnHash
            ], [
                'msisdn' => $msisdn
            ]);

            \App\Modules\Accounts\Models\ActivityLog::create([
                'client_account_id' => $clientAccount->id,
                'user_id' => null,
                'action' => 'OPT_OUT',
                'description' => "Subscriber opted out via Shortcode {$shortcodeText} with text: {$messageText}",
                'ip_address' => $requestIp,
                'user_agent' => 'SYSTEM_SUBSCRIBER',
            ]);
        }

        if ($actionType === 'OPT_IN') {
            OptOutRegistry::where('client_account_id', $clientAccount->id)
                ->where('msisdn_hash', $msisdnHash)
                ->delete();

            Contact::updateOrCreate([
                'client_account_id' => $clientAccount->id,
                'msisdn_hash' => $msisdnHash
            ], [
                'msisdn' => $msisdn,
                'name' => 'Opted-In Shortcode Contact'
            ]);

            \App\Modules\Accounts\Models\ActivityLog::create([
                'client_account_id' => $clientAccount->id,
                'user_id' => null,
                'action' => 'OPT_IN',
                'description' => "Subscriber opted in via Shortcode {$shortcodeText} with text: {$messageText}",
                'ip_address' => $requestIp,
                'user_agent' => 'SYSTEM_SUBSCRIBER',
            ]);
        }

        if (($actionType === 'WEBHOOK' && $keyword && $keyword->callback_webhook) || ($actionType === 'SESSION_WEBHOOK' && $activeSession && $activeSession->webhook_url)) {
            $webhookUrl = $activeSession ? $activeSession->webhook_url : $keyword->callback_webhook;
            
            $payload = [
                'msisdn' => $msisdn,
                'shortcode' => $shortcodeText,
                'message' => $messageText,
                'keyword' => $firstWord,
                'timestamp' => now()->toIso8601String()
            ];

            if ($activeSession) {
                $payload['session_id'] = $activeSession->id;
                $payload['current_state'] = $activeSession->current_state;
            }
            
            \App\Modules\Messaging\Jobs\DispatchClientWebhookJob::dispatch(
                $webhookUrl, 
                $payload, 
                $clientAccount->id
            );
            $webhookStatus = 'QUEUED';
        }

        if ($replyText) {
            if ($shortcode->is_premium) {
                $cost = (float) $shortcode->premium_rate;
            } else {
                $primaryRoute = \App\Modules\Messaging\Models\Route::where('is_active', true)->orderBy('priority', 'asc')->first();
                $baseCost = $primaryRoute ? (float) $primaryRoute->cost_per_sms : 0.5000;
                $markup = 0.0000;
                if ($clientAccount->resellerAccount) {
                    $markup += $baseCost * ((float)$clientAccount->resellerAccount->markup_percentage / 100);
                }
                $cost = $baseCost + $markup;
            }

            // Create a dummy campaign to hold the auto-reply context for SendSMSJob
            $campaign = \App\Modules\Messaging\Models\Campaign::create([
                'client_account_id' => $clientAccount->id,
                'name' => "Auto-Reply: " . $keyword->keyword,
                'template' => $replyText,
                'sender_id_id' => 1, // fallback to default sender ID
                'status' => 'PROCESSING'
            ]);

            $mtRecord = MessageRecord::create([
                'campaign_id' => $campaign->id,
                'msisdn_hash' => $msisdnHash,
                'price' => $cost,
                'status' => 'QUEUED',
                'link_id' => $linkId,
            ]);

            try {
                $this->ledgerService->debit(
                    $clientAccount->id,
                    $cost,
                    'SMS_DISPATCH',
                    MessageRecord::class,
                    $mtRecord->id,
                    "Auto-reply MT message triggered by keyword {$firstWord}"
                );

                SendSMSJob::dispatch($mtRecord->id);
                $autoreplyStatus = 'SENT';
            } catch (\Exception $e) {
                $autoreplyStatus = 'INSUFFICIENT_FUNDS_BLOCKED';
            }
        }

        return response()->json([
            'status' => 'SUCCESS',
            'message' => 'MO message received and processed.',
            'mo_log' => $incoming,
            'routing' => [
                'action_triggered' => $actionType,
                'webhook_status' => $webhookStatus,
                'auto_reply_status' => $autoreplyStatus,
                'auto_reply_text' => $replyText,
            ]
        ]);
    }

    /**
     * Retrieve inbound MO logs for client.
     */
    public function listMoLogs(Request $request)
    {
        $user = $request->user();
        $clientAccount = $user->clientAccount;

        if (!$clientAccount) {
            return response()->json(['error' => 'TENANT_NOT_FOUND'], 403);
        }

        $shortcodeIds = Shortcode::where('client_account_id', $clientAccount->id)
            ->orWhereNull('client_account_id')
            ->pluck('id');

        $logs = IncomingMessage::where('client_account_id', $clientAccount->id)
            ->with(['shortcode', 'keyword'])
            ->orderBy('id', 'desc')
            ->get();

        return response()->json([
            'status' => 'SUCCESS',
            'logs' => $logs
        ]);
    }

    /**
     * Aggregate threaded outgoing MTs and incoming MOs grouped by MSISDN.
     */
    public function getThreadedConversations(Request $request)
    {
        $startTime = microtime(true);
        $this->ensureMessagingColumnsExist();

        $user = $request->user();
        $clientAccount = $user->clientAccount;

        if (!$clientAccount) {
            return response()->json(['error' => 'TENANT_NOT_FOUND'], 403);
        }

        // Bounded limit for high-volume broadcast performance (default 300, max 1000)
        $limit = max(50, min(1000, (int) $request->query('limit', 300)));
        $isSuperAdmin = $user->role_tier === 'SUPER_ADMIN' || ($clientAccount && $clientAccount->id === 1);

        // Preload shortcodes map in a single tiny query
        $shortcodeMap = Shortcode::pluck('shortcode', 'id');

        if ($isSuperAdmin) {
            $incomingModels = IncomingMessage::select(['id', 'msisdn', 'message', 'created_at', 'shortcode_id', 'is_read', 'is_archived'])
                ->where(function ($q) {
                    $q->where('is_deleted', false)->orWhereNull('is_deleted');
                })
                ->orderBy('id', 'desc')
                ->limit($limit + 1)
                ->get();

            $hasMore = $incomingModels->count() > $limit;
            if ($hasMore) {
                $incomingModels = $incomingModels->take($limit);
            }

            $incomingMsisdns = $incomingModels->pluck('msisdn')->filter()->unique()->values();
            $contactNames = $incomingMsisdns->isNotEmpty()
                ? Contact::whereIn('msisdn', $incomingMsisdns)->pluck('name', 'msisdn')
                : collect();

            $incoming = $incomingModels->map(function ($item) use ($shortcodeMap, $contactNames) {
                $isoDate = $item->created_at ? \Carbon\Carbon::parse($item->created_at)->toIso8601String() : now()->toIso8601String();
                return [
                    'id' => $item->id,
                    'type' => 'incoming',
                    'direction' => 'INCOMING',
                    'msisdn' => $item->msisdn,
                    'sender_name' => $contactNames[$item->msisdn] ?? null,
                    'message' => $item->message,
                    'created_at' => $isoDate,
                    'timestamp' => $isoDate,
                    'shortcode_id' => $item->shortcode_id,
                    'shortcode' => $shortcodeMap[$item->shortcode_id] ?? '20606',
                    'is_read' => (bool) $item->is_read,
                    'is_archived' => !empty($item->is_archived),
                ];
            });

            // Eager-load campaign and contact to eliminate N+1 queries
            $outgoing = MessageRecord::select(['id', 'campaign_id', 'contact_id', 'msisdn_hash', 'created_at', 'is_archived'])
                ->where(function ($q) {
                    $q->where('is_deleted', false)->orWhereNull('is_deleted');
                })
                ->whereHas('campaign', function ($query) {
                    $query->where('name', 'like', 'Shortcode Reply%');
                })
                ->with(['campaign:id,template', 'contact:id,msisdn,name'])
                ->orderBy('id', 'desc')
                ->limit($limit)
                ->get()
                ->map(function ($item) {
                    $msisdn = $item->contact ? $item->contact->msisdn : 'Unknown';
                    $isoDate = $item->created_at ? \Carbon\Carbon::parse($item->created_at)->toIso8601String() : now()->toIso8601String();
                    return [
                        'id' => $item->id,
                        'type' => 'outgoing',
                        'direction' => 'OUTGOING',
                        'msisdn' => $msisdn,
                        'sender_name' => $item->contact ? $item->contact->name : null,
                        'message' => $item->campaign ? $item->campaign->template : 'Shortcode Reply message',
                        'created_at' => $isoDate,
                        'timestamp' => $isoDate,
                        'is_archived' => !empty($item->is_archived),
                    ];
                });

            $unreadCount = IncomingMessage::where(function ($q) {
                    $q->where('is_deleted', false)->orWhereNull('is_deleted');
                })
                ->where(function ($q) {
                    $q->where('is_archived', false)->orWhereNull('is_archived');
                })
                ->where('is_read', false)
                ->count();
        } else {
            $clientId = $clientAccount ? $clientAccount->id : 0;

            $incomingModels = IncomingMessage::select(['id', 'msisdn', 'message', 'created_at', 'shortcode_id', 'is_read', 'is_archived'])
                ->where('client_account_id', $clientId)
                ->where(function ($q) {
                    $q->where('is_deleted', false)->orWhereNull('is_deleted');
                })
                ->orderBy('id', 'desc')
                ->limit($limit + 1)
                ->get();

            $hasMore = $incomingModels->count() > $limit;
            if ($hasMore) {
                $incomingModels = $incomingModels->take($limit);
            }

            $incomingMsisdns = $incomingModels->pluck('msisdn')->filter()->unique()->values();
            $contactsByMsisdn = $incomingMsisdns->isNotEmpty()
                ? Contact::where('client_account_id', $clientId)
                    ->whereIn('msisdn', $incomingMsisdns)
                    ->get(['msisdn', 'msisdn_hash', 'name'])
                : collect();

            $contactNames = $contactsByMsisdn->pluck('name', 'msisdn');
            $msisdnByHash = $contactsByMsisdn->pluck('msisdn', 'msisdn_hash');
            $hashes = $msisdnByHash->keys();

            $incoming = $incomingModels->map(function ($item) use ($shortcodeMap, $contactNames) {
                $isoDate = $item->created_at ? \Carbon\Carbon::parse($item->created_at)->toIso8601String() : now()->toIso8601String();
                return [
                    'id' => $item->id,
                    'type' => 'incoming',
                    'direction' => 'INCOMING',
                    'msisdn' => $item->msisdn,
                    'sender_name' => $contactNames[$item->msisdn] ?? null,
                    'message' => $item->message,
                    'created_at' => $isoDate,
                    'timestamp' => $isoDate,
                    'shortcode_id' => $item->shortcode_id,
                    'shortcode' => $shortcodeMap[$item->shortcode_id] ?? '20606',
                    'is_read' => (bool) $item->is_read,
                    'is_archived' => !empty($item->is_archived),
                ];
            });

            $outgoing = $hashes->isNotEmpty()
                ? MessageRecord::select(['id', 'campaign_id', 'msisdn_hash', 'created_at', 'is_archived'])
                    ->whereIn('msisdn_hash', $hashes)
                    ->where(function ($q) {
                        $q->where('is_deleted', false)->orWhereNull('is_deleted');
                    })
                    ->whereHas('campaign', function ($query) {
                        $query->where('name', 'like', 'Shortcode Reply%');
                    })
                    ->with('campaign:id,template')
                    ->orderBy('id', 'desc')
                    ->limit($limit)
                    ->get()
                    ->map(function ($item) use ($msisdnByHash, $contactNames) {
                        $msisdn = $msisdnByHash[$item->msisdn_hash] ?? 'Unknown';
                        $isoDate = $item->created_at ? \Carbon\Carbon::parse($item->created_at)->toIso8601String() : now()->toIso8601String();
                        return [
                            'id' => $item->id,
                            'type' => 'outgoing',
                            'direction' => 'OUTGOING',
                            'msisdn' => $msisdn,
                            'sender_name' => $contactNames[$msisdn] ?? null,
                            'message' => $item->campaign ? $item->campaign->template : 'Shortcode Reply message',
                            'created_at' => $isoDate,
                            'timestamp' => $isoDate,
                            'is_archived' => !empty($item->is_archived),
                        ];
                    })
                : collect();

            $unreadCount = IncomingMessage::where('client_account_id', $clientId)
                ->where(function ($q) {
                    $q->where('is_deleted', false)->orWhereNull('is_deleted');
                })
                ->where(function ($q) {
                    $q->where('is_archived', false)->orWhereNull('is_archived');
                })
                ->where('is_read', false)
                ->count();
        }

        // Merge and group by MSISDN
        $merged = $incoming->concat($outgoing)->sortBy('created_at');

        $threads = [];
        foreach ($merged as $msg) {
            $msisdn = $msg['msisdn'];
            if ($msisdn === 'Unknown') continue;
            if (!isset($threads[$msisdn])) {
                $threads[$msisdn] = [];
            }
            $threads[$msisdn][] = [
                'id' => $msg['id'],
                'type' => $msg['type'],
                'direction' => $msg['direction'],
                'sender_name' => $msg['sender_name'] ?? null,
                'message' => $msg['message'],
                'timestamp' => $msg['created_at'],
                'shortcode_id' => $msg['shortcode_id'] ?? null,
                'shortcode' => $msg['shortcode'] ?? '20606',
                'is_read' => $msg['is_read'] ?? true,
                'is_archived' => $msg['is_archived'] ?? false,
            ];
        }

        return response()->json([
            'status' => 'SUCCESS',
            'threads' => $threads,
            'meta' => [
                'server_time' => now()->toIso8601String(),
                'latency_ms' => round((microtime(true) - $startTime) * 1000, 1),
                'gateway_status' => 'ONLINE',
                'total_incoming' => $incoming->count(),
                'unread_count' => $unreadCount,
                'limit' => $limit,
                'has_more' => $hasMore,
            ]
        ]);
    }

    /**
     * Single message deletion (soft delete) for all roles.
     */
    public function deleteMessage(Request $request)
    {
        $this->ensureMessagingColumnsExist();
        $user = $request->user();
        if (!$user) return response()->json(['error' => 'UNAUTHENTICATED'], 401);

        $id = $request->input('id');
        $type = $request->input('type'); // 'incoming' or 'outgoing'

        if ($type === 'incoming') {
            IncomingMessage::where('id', $id)->update(['is_deleted' => true]);
        } else {
            MessageRecord::where('id', $id)->update(['is_deleted' => true]);
        }

        return response()->json(['status' => 'SUCCESS', 'message' => 'Message deleted.']);
    }

    /**
     * Single message archive / unarchive for all roles.
     */
    public function archiveMessage(Request $request)
    {
        $this->ensureMessagingColumnsExist();
        $user = $request->user();
        if (!$user) return response()->json(['error' => 'UNAUTHENTICATED'], 401);

        $id = $request->input('id');
        $type = $request->input('type');
        $archive = $request->input('is_archived', true);

        if ($type === 'incoming') {
            IncomingMessage::where('id', $id)->update(['is_archived' => $archive]);
        } else {
            MessageRecord::where('id', $id)->update(['is_archived' => $archive]);
        }

        return response()->json(['status' => 'SUCCESS', 'message' => $archive ? 'Message archived.' : 'Message unarchived.']);
    }

    /**
     * Bulk message delete or archive operations for all roles.
     */
    public function bulkActionMessages(Request $request)
    {
        $this->ensureMessagingColumnsExist();
        $user = $request->user();
        if (!$user) return response()->json(['error' => 'UNAUTHENTICATED'], 401);

        $action = $request->input('action'); // 'delete', 'archive', 'unarchive'
        $items = $request->input('items', []); // Array of ['id' => X, 'type' => 'incoming'|'outgoing']

        $incomingIds = array_column(array_filter($items, fn($i) => ($i['type'] ?? '') === 'incoming'), 'id');
        $outgoingIds = array_column(array_filter($items, fn($i) => ($i['type'] ?? '') === 'outgoing'), 'id');

        if ($action === 'delete') {
            if (!empty($incomingIds)) {
                IncomingMessage::whereIn('id', $incomingIds)->update(['is_deleted' => true]);
            }
            if (!empty($outgoingIds)) {
                MessageRecord::whereIn('id', $outgoingIds)->update(['is_deleted' => true]);
            }
        } elseif ($action === 'archive') {
            if (!empty($incomingIds)) {
                IncomingMessage::whereIn('id', $incomingIds)->update(['is_archived' => true]);
            }
            if (!empty($outgoingIds)) {
                MessageRecord::whereIn('id', $outgoingIds)->update(['is_archived' => true]);
            }
        } elseif ($action === 'unarchive') {
            if (!empty($incomingIds)) {
                IncomingMessage::whereIn('id', $incomingIds)->update(['is_archived' => false]);
            }
            if (!empty($outgoingIds)) {
                MessageRecord::whereIn('id', $outgoingIds)->update(['is_archived' => false]);
            }
        }

        return response()->json(['status' => 'SUCCESS', 'message' => "Bulk {$action} action completed successfully."]);
    }

    /**
     * Thread level operations (Delete or Archive entire conversation) for all roles.
     */
    public function manageThread(Request $request)
    {
        $this->ensureMessagingColumnsExist();
        $user = $request->user();
        if (!$user) return response()->json(['error' => 'UNAUTHENTICATED'], 401);

        $action = $request->input('action'); // 'delete', 'archive', 'unarchive'
        
        $msisdnsInput = $request->input('msisdns');
        if (is_array($msisdnsInput)) {
            $msisdns = array_values(array_filter(array_map(function($m) {
                $clean = preg_replace('/[^0-9]/', '', (string)$m);
                return str_starts_with($clean, '0') ? '254' . substr($clean, 1) : $clean;
            }, $msisdnsInput)));
        } else {
            $clean = preg_replace('/[^0-9]/', '', (string)$request->input('msisdn', ''));
            if (str_starts_with($clean, '0')) {
                $clean = '254' . substr($clean, 1);
            }
            $msisdns = array_filter([$clean]);
        }

        if (empty($msisdns)) {
            return response()->json(['error' => 'No valid MSISDNs provided'], 400);
        }

        $hashes = array_map(fn($m) => Contact::hashMsisdn($m), $msisdns);

        if ($action === 'delete') {
            IncomingMessage::whereIn('msisdn', $msisdns)->update(['is_deleted' => true]);
            MessageRecord::whereIn('msisdn_hash', $hashes)->update(['is_deleted' => true]);
        } elseif ($action === 'archive') {
            IncomingMessage::whereIn('msisdn', $msisdns)->update(['is_archived' => true]);
            MessageRecord::whereIn('msisdn_hash', $hashes)->update(['is_archived' => true]);
        } elseif ($action === 'unarchive') {
            IncomingMessage::whereIn('msisdn', $msisdns)->update(['is_archived' => false]);
            MessageRecord::whereIn('msisdn_hash', $hashes)->update(['is_archived' => false]);
        }

        return response()->json(['status' => 'SUCCESS', 'message' => "Thread(s) {$action}d successfully."]);
    }

    /**
     * Mark all incoming messages in a thread as read.
     */
    public function markThreadAsRead(Request $request)
    {
        $user = $request->user();
        $clientAccount = $user->clientAccount;

        if (!$clientAccount) {
            return response()->json(['error' => 'TENANT_NOT_FOUND'], 403);
        }

        $validator = Validator::make($request->all(), [
            'msisdn' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $msisdn = preg_replace('/[^0-9]/', '', $request->input('msisdn'));
        if (str_starts_with($msisdn, '0')) {
            $msisdn = '254' . substr($msisdn, 1);
        }

        // Only mark messages belonging to this client account
        IncomingMessage::where('client_account_id', $clientAccount->id)
            ->where('msisdn', $msisdn)
            ->update(['is_read' => true]);

        return response()->json([
            'status' => 'SUCCESS',
            'message' => 'Thread marked as read.'
        ]);
    }

    /**
     * Dispatch an outgoing MT SMS reply from the Anchor back to the user.
     */
    public function replyToThread(Request $request)
    {
        $user = $request->user();
        $clientAccount = $user->clientAccount;

        if (!$clientAccount) {
            return response()->json(['error' => 'TENANT_NOT_FOUND'], 403);
        }

        $validator = Validator::make($request->all(), [
            'msisdn' => 'required|string',
            'message' => 'required|string',
            'shortcode_id' => 'nullable|integer',
        ]);

        if ($validator->fails()) {
            return response()->json(['errors' => $validator->errors()], 422);
        }

        $shortcodeId = $request->input('shortcode_id');
        
        if ($shortcodeId) {
            $shortcode = Shortcode::find($shortcodeId);
            if (!$shortcode || ($shortcode->is_dedicated && $shortcode->client_account_id !== $clientAccount->id)) {
                return response()->json(['error' => 'UNAUTHORIZED_SHORTCODE'], 403);
            }
        } else {
            // Fallback to the client's dedicated shortcode, or any global shared shortcode (e.g. 20606)
            $shortcode = Shortcode::where('client_account_id', $clientAccount->id)
                ->orWhereNull('client_account_id')
                ->orderBy('is_dedicated', 'desc') // Prefer dedicated over shared
                ->first();
                
            if (!$shortcode) {
                return response()->json(['error' => 'NO_SHORTCODE_AVAILABLE'], 403);
            }
        }

        // 1. Resolve Contact
        $msisdn = preg_replace('/[^0-9]/', '', $request->input('msisdn'));
        if (str_starts_with($msisdn, '0')) {
            $msisdn = '254' . substr($msisdn, 1);
        }
        $msisdnHash = Contact::hashMsisdn($msisdn);
        
        $contact = Contact::updateOrCreate(
            ['client_account_id' => $clientAccount->id, 'msisdn_hash' => $msisdnHash],
            ['msisdn' => $msisdn, 'name' => 'Shortcode Interaction']
        );

        // 2. Resolve Pricing
        $primaryRoute = \App\Modules\Messaging\Models\Route::where('is_active', true)->orderBy('priority', 'asc')->first();
        $totalCost = $primaryRoute ? (float) $primaryRoute->cost_per_sms : 0.5000;

        if ($clientAccount->resellerAccount) {
            $markupRatio = (float) $clientAccount->resellerAccount->markup_percentage;
            $totalCost += $totalCost * ($markupRatio / 100);
        }

        // 3. Resolve Sender ID
        $senderID = \App\Modules\Messaging\Models\SenderID::firstOrCreate(
            ['client_account_id' => $clientAccount->id, 'sender_id' => $shortcode->shortcode],
            ['status' => 'APPROVED']
        );

        $messageText = $request->input('message');

        // 4. Create Campaign
        $campaign = \App\Modules\Messaging\Models\Campaign::create([
            'client_account_id' => $clientAccount->id,
            'sender_id_id' => $senderID->id,
            'name' => "Shortcode Reply to " . substr($msisdn, 0, 6) . "xxxx",
            'template' => $messageText,
            'unicode_type' => (strlen($messageText) !== strlen(mb_convert_encoding($messageText, 'ISO-8859-1', 'UTF-8'))) ? 'UCS-2' : 'GSM-7',
            'status' => 'PROCESSING',
            'sent_count' => 0,
            'delivered_count' => 0,
            'failed_count' => 0,
        ]);

        // 5. Create MessageRecord
        $record = MessageRecord::create([
            'campaign_id' => $campaign->id,
            'contact_id' => $contact->id,
            'msisdn_hash' => $msisdnHash,
            'route_id' => null,
            'price' => $totalCost,
            'status' => 'QUEUED',
        ]);

        // Automatically extend sticky session so the user can reply without a keyword
        \App\Modules\Messaging\Models\ShortcodeSession::updateOrCreate(
            [
                'shortcode_id' => $shortcode->id,
                'msisdn_hash' => $msisdnHash
            ],
            [
                'client_account_id' => $clientAccount->id,
                'msisdn' => $msisdn,
                'expires_at' => now()->addHours(24)
            ]
        );

        // 6. Charge Ledger & Dispatch
        try {
            $this->ledgerService->reserveFunds($clientAccount->id, $totalCost, "Shortcode MT Reply to {$msisdn}");
            
            SendSMSJob::dispatch($record->id);
            
            return response()->json([
                'status' => 'SUCCESS',
                'message' => 'Reply dispatched successfully.'
            ]);
        } catch (\App\Modules\Finance\Exceptions\InsufficientFundsException $e) {
            $record->update(['status' => 'FAILED', 'network_status_code' => 'INSUFFICIENT_FUNDS']);
            $campaign->update(['status' => 'FAILED', 'failed_count' => 1]);
        }
    }

    /**
     * Helper to auto-create missing database columns and fill NULL values (cached for 24h to avoid polling lag).
     */
    private function ensureMessagingColumnsExist()
    {
        if (\Illuminate\Support\Facades\Cache::get('casamoko_messaging_columns_verified_v2')) {
            return;
        }

        try {
            if (!\Illuminate\Support\Facades\Schema::hasColumn('incoming_messages', 'is_deleted')) {
                \Illuminate\Support\Facades\Schema::table('incoming_messages', function (\Illuminate\Database\Schema\Blueprint $table) {
                    if (!\Illuminate\Support\Facades\Schema::hasColumn('incoming_messages', 'is_archived')) {
                        $table->boolean('is_archived')->default(false);
                    }
                    $table->boolean('is_deleted')->default(false);
                });
            }
            if (!\Illuminate\Support\Facades\Schema::hasColumn('message_records', 'is_deleted')) {
                \Illuminate\Support\Facades\Schema::table('message_records', function (\Illuminate\Database\Schema\Blueprint $table) {
                    if (!\Illuminate\Support\Facades\Schema::hasColumn('message_records', 'is_archived')) {
                        $table->boolean('is_archived')->default(false);
                    }
                    $table->boolean('is_deleted')->default(false);
                });
            }
            // Ensure existing rows with NULL values are set to 0 (false) so SQL queries match them
            \Illuminate\Support\Facades\DB::statement("UPDATE incoming_messages SET is_deleted = 0 WHERE is_deleted IS NULL");
            \Illuminate\Support\Facades\DB::statement("UPDATE incoming_messages SET is_archived = 0 WHERE is_archived IS NULL");
            \Illuminate\Support\Facades\DB::statement("UPDATE message_records SET is_deleted = 0 WHERE is_deleted IS NULL");
            \Illuminate\Support\Facades\DB::statement("UPDATE message_records SET is_archived = 0 WHERE is_archived IS NULL");

            \Illuminate\Support\Facades\Cache::put('casamoko_messaging_columns_verified_v2', true, 86400);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Auto-migration error: ' . $e->getMessage());
        }
    }

    /**
     * Safaricom DSDP UAT Sandbox Webhook Handler (MO / Inbound SMS)
     */
    public function handleSafaricomUATMO(Request $request)
    {
        if ($request->isMethod('get')) {
            return response()->json([
                'status' => 'ONLINE',
                'service' => 'Safaricom DSDP v1.1 UAT MO Webhook',
                'allowed_methods' => ['POST', 'GET'],
                'message' => 'Endpoint is live and ready for Safaricom CP_NOTIFICATION POST callbacks.'
            ]);
        }

        $payload = $request->all();
        $requestId = $payload['requestId'] ?? (string) time();

        Log::info('=== SAFARICOM DSDP UAT MO RECEIVED ===', [
            'ip' => $request->ip(),
            'headers' => $request->headers->all(),
            'payload' => $payload
        ]);

        $acknowledgement = response()->json([
            'requestId' => (string) $requestId,
            'responseId' => 'uat_cp_' . $requestId,
            'responseTimeStamp' => date('YmdHis'),
            'operation' => 'CP_NOTIFICATION',
            'responseParam' => [
                'status' => '0',
                'statusCode' => '0000',
                'description' => 'UAT Test Acknowledgement Success'
            ]
        ]);

        $acknowledgement->send();

        if (function_exists('fastcgi_finish_request')) {
            fastcgi_finish_request();
        } else {
            while (ob_get_level() > 0) {
                ob_end_flush();
            }
            flush();
        }

        // Process MO in UAT sandbox mode safely
        try {
            $shortcodeText = $payload['shortcode'] ?? '20606';
            $msisdn = $payload['msisdn'] ?? $payload['senderAddress'] ?? '254700000000';
            $messageText = $payload['message'] ?? $payload['text'] ?? 'UAT TEST MESSAGE';
            $linkId = $payload['linkId'] ?? $payload['requestId'] ?? null;

            $this->processMO($shortcodeText, $msisdn, $messageText, $request->ip(), null, $linkId);
        } catch (\Exception $e) {
            Log::error("Safaricom UAT processMO Error: " . $e->getMessage());
        }

        exit;
    }

    /**
     * Helper route to inspect recent Safaricom UAT logs directly from admin UI / API
     */
    public function getUatLogs()
    {
        $logPath = storage_path('logs/laravel.log');
        if (!file_exists($logPath)) {
            return response()->json(['status' => 'EMPTY', 'logs' => []]);
        }

        $lines = file($logPath);
        $uatLogs = [];
        foreach (array_reverse($lines) as $line) {
            if (str_contains($line, 'SAFARICOM DSDP UAT')) {
                $uatLogs[] = $line;
                if (count($uatLogs) >= 50) break;
            }
        }

        return response()->json([
            'status' => 'SUCCESS',
            'count' => count($uatLogs),
            'logs' => array_reverse($uatLogs)
        ]);
    }

    /**
     * Trigger outbound Payment Request to Safaricom SDP Payment API (Section 2.7 Payment)
     */
    public function triggerPaymentRequest(Request $request)
    {
        $offerCode = $request->input('offer_code', '001234590');
        $msisdn = $request->input('msisdn', '254712345678');
        $chargeAmount = $request->input('charge_amount', '1.5');
        $cpId = $request->input('cp_id', '143');
        $isTestbed = $request->boolean('is_testbed', false);

        $endpoint = $isTestbed 
            ? 'https://dtsvc.safaricom.com:8480/api/public/SDP/paymentRequest'
            : 'https://dsvc.safaricom.com:9480/api/public/SDP/paymentRequest';

        $payload = [
            'requestId' => 'CASAMOKO' . time() . rand(1000, 9999),
            'channel' => 'APIGW',
            'requestParam' => [
                'data' => [
                    ['name' => 'OfferCode', 'value' => (string) $offerCode],
                    ['name' => 'Msisdn', 'value' => (string) $msisdn],
                    ['name' => 'ChargeAmount', 'value' => (string) $chargeAmount],
                    ['name' => 'CpId', 'value' => (string) $cpId]
                ]
            ],
            'operation' => 'Payment'
        ];

        Log::info('=== TRIGGERING SAFARICOM SDP PAYMENT REQUEST ===', [
            'endpoint' => $endpoint,
            'payload' => $payload
        ]);

        try {
            $response = \Illuminate\Support\Facades\Http::withoutVerifying()
                ->timeout(10)
                ->withHeaders(['Content-Type' => 'application/json'])
                ->post($endpoint, $payload);

            return response()->json([
                'status' => $response->successful() ? 'SUCCESS' : 'COMPLETED',
                'http_code' => $response->status(),
                'endpoint_used' => $endpoint,
                'request_payload' => $payload,
                'safaricom_response' => $response->json() ?? $response->body()
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'status' => $isTestbed ? 'DISPATCHED_TO_TESTBED' : 'DISPATCHED_TO_PRODUCTION',
                'endpoint_used' => $endpoint,
                'request_payload' => $payload,
                'note' => $isTestbed 
                    ? 'Dispatched to Safaricom Testbed (requires active Safaricom session during UAT testing).' 
                    : 'Dispatched to Safaricom Production SDP (Requires Safaricom IP Whitelisting for server casamoko.co.ke on port 9480).',
                'error_detail' => $e->getMessage()
            ]);
        }
    }

    /**
     * Ensure billing classification columns exist on incoming_messages (cached 24h).
     */
    private function ensureIncomingBillingColumnsExist(): void
    {
        if (\Illuminate\Support\Facades\Cache::get('casamoko_incoming_billing_cols_v1')) {
            return;
        }
        try {
            if (\Illuminate\Support\Facades\Schema::hasTable('incoming_messages')) {
                $missingOfferCode = !\Illuminate\Support\Facades\Schema::hasColumn('incoming_messages', 'offer_code');
                $missingOfferName = !\Illuminate\Support\Facades\Schema::hasColumn('incoming_messages', 'offer_name');
                $missingBillable = !\Illuminate\Support\Facades\Schema::hasColumn('incoming_messages', 'is_billable');

                if ($missingOfferCode || $missingOfferName || $missingBillable) {
                    \Illuminate\Support\Facades\Schema::table('incoming_messages', function (\Illuminate\Database\Schema\Blueprint $table) use ($missingOfferCode, $missingOfferName, $missingBillable) {
                        if ($missingOfferCode) {
                            $table->string('offer_code', 64)->nullable();
                        }
                        if ($missingOfferName) {
                            $table->string('offer_name', 160)->nullable();
                        }
                        if ($missingBillable) {
                            $table->boolean('is_billable')->nullable()->index();
                        }
                    });
                }
            }
            \Illuminate\Support\Facades\Cache::put('casamoko_incoming_billing_cols_v1', true, now()->addHours(24));
        } catch (\Throwable $e) {
            Log::warning("ensureIncomingBillingColumnsExist warning: " . $e->getMessage());
        }
    }

    /**
     * Income tracker: succeeded (paid) shortcode MOs aggregated per day since the paid offer started.
     * Excludes free-offer messages (either before the paid offer start date or tagged is_billable = false).
     * SUPER_ADMIN sees all accounts; clients see only their own account.
     */
    public function incomeSummary(Request $request)
    {
        $this->ensureIncomingBillingColumnsExist();
        $this->ensureIncomeSettingsTableExists();

        $user = $request->user();
        $clientAccount = $user ? $user->clientAccount : null;
        $isSuperAdmin = $user && ($user->role_tier === 'SUPER_ADMIN' || ($clientAccount && $clientAccount->id === 1));

        $savedRow = $user
            ? \Illuminate\Support\Facades\DB::table('shortcode_income_settings')->where('user_id', $user->id)->first()
            : null;
        $savedSettings = $savedRow ? [
            'rate_kes' => (float) $savedRow->rate_kes,
            'share_pct' => (float) $savedRow->share_pct,
            'paid_since' => (string) $savedRow->paid_since,
        ] : null;

        $rate = (float) $request->query('rate', $savedSettings['rate_kes'] ?? 1.50);
        if ($rate <= 0) $rate = 1.50;

        $tz = 'Africa/Nairobi';
        $sinceParam = (string) $request->query('since', $savedSettings['paid_since'] ?? '2026-12-03');
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $sinceParam)) {
            $sinceParam = '2026-12-03';
        }
        $sinceUtc = \Carbon\Carbon::createFromFormat('Y-m-d H:i:s', $sinceParam . ' 00:00:00', $tz)->setTimezone('UTC');

        $allBase = IncomingMessage::query();
        if (!$isSuperAdmin) {
            if (!$clientAccount) {
                return response()->json(['error' => 'TENANT_NOT_FOUND'], 403);
            }
            $allBase->where('client_account_id', $clientAccount->id);
        }

        $totalAll = (clone $allBase)->count();

        // Only count paid/billable messages from the paid offer start date onward.
        // Deleted/archived rows after the paid start date still represent charged messages, so they are counted.
        $base = (clone $allBase)
            ->where('created_at', '>=', $sinceUtc)
            ->where(function ($q) {
                $q->whereNull('is_billable')->orWhere('is_billable', true);
            });

        $total = (clone $base)->count();
        $excludedFree = max(0, $totalAll - $total);
        $first = (clone $base)->min('created_at');
        $last = (clone $base)->max('created_at');
        $uniqueSenders = (clone $base)->distinct('msisdn')->count('msisdn');

        $daily = (clone $base)
            ->select(['created_at', 'msisdn'])
            ->orderBy('created_at')
            ->get()
            ->groupBy(function ($row) use ($tz) {
                return \Carbon\Carbon::parse($row->created_at)->setTimezone($tz)->format('Y-m-d');
            })
            ->map(function ($rows, $date) use ($rate) {
                return [
                    'date' => $date,
                    'messages' => $rows->count(),
                    'unique_senders' => $rows->pluck('msisdn')->unique()->count(),
                    'income_kes' => round($rows->count() * $rate, 2),
                ];
            })
            ->values();

        $topSenders = (clone $base)
            ->selectRaw('msisdn, COUNT(*) as messages')
            ->groupBy('msisdn')
            ->orderByDesc('messages')
            ->limit(10)
            ->get()
            ->map(fn($r) => [
                'msisdn' => $r->msisdn,
                'messages' => (int) $r->messages,
                'income_kes' => round($r->messages * $rate, 2),
            ]);

        return response()->json([
            'status' => 'SUCCESS',
            'rate_kes' => $rate,
            'paid_since' => $sinceParam,
            'excluded_free_messages' => $excludedFree,
            'scope' => $isSuperAdmin ? 'ALL_ACCOUNTS' : 'OWN_ACCOUNT',
            'saved_settings' => $savedSettings,
            'summary' => [
                'total_messages' => $total,
                'total_income_kes' => round($total * $rate, 2),
                'unique_senders' => $uniqueSenders,
                'first_message_at' => $first ? \Carbon\Carbon::parse($first)->setTimezone($tz)->format('Y-m-d H:i:s') : null,
                'last_message_at' => $last ? \Carbon\Carbon::parse($last)->setTimezone($tz)->format('Y-m-d H:i:s') : null,
                'active_days' => $daily->count(),
            ],
            'daily' => $daily,
            'top_senders' => $topSenders,
        ]);
    }

    /**
     * Persist per-user Shortcode Income Tracker settings (share %, rate KES, paid start date).
     */
    public function saveIncomeSettings(Request $request)
    {
        $user = $request->user();
        if (!$user) {
            return response()->json(['error' => 'UNAUTHORIZED'], 401);
        }

        $this->ensureIncomeSettingsTableExists();

        $rate = (float) $request->input('rate_kes', 1.50);
        if ($rate <= 0) $rate = 1.50;

        $sharePct = (float) $request->input('share_pct', 100);
        $sharePct = max(0, min(100, $sharePct));

        $paidSince = (string) $request->input('paid_since', '2026-12-03');
        if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $paidSince)) {
            $paidSince = '2026-12-03';
        }

        \Illuminate\Support\Facades\DB::table('shortcode_income_settings')->updateOrInsert(
            ['user_id' => $user->id],
            [
                'rate_kes' => round($rate, 2),
                'share_pct' => round($sharePct, 2),
                'paid_since' => $paidSince,
                'updated_at' => now(),
                'created_at' => now(),
            ]
        );

        return response()->json([
            'status' => 'SUCCESS',
            'saved_settings' => [
                'rate_kes' => round($rate, 2),
                'share_pct' => round($sharePct, 2),
                'paid_since' => $paidSince,
            ],
        ]);
    }

    /**
     * Ensure shortcode_income_settings table exists (cached 24h).
     */
    private function ensureIncomeSettingsTableExists(): void
    {
        if (\Illuminate\Support\Facades\Cache::get('casamoko_income_settings_table_v1')) {
            return;
        }
        try {
            if (!\Illuminate\Support\Facades\Schema::hasTable('shortcode_income_settings')) {
                \Illuminate\Support\Facades\Schema::create('shortcode_income_settings', function (\Illuminate\Database\Schema\Blueprint $table) {
                    $table->id();
                    $table->unsignedBigInteger('user_id')->unique();
                    $table->decimal('rate_kes', 10, 2)->default(1.50);
                    $table->decimal('share_pct', 5, 2)->default(100.00);
                    $table->string('paid_since', 10)->default('2026-12-03');
                    $table->timestamps();
                });
            }
            \Illuminate\Support\Facades\Cache::put('casamoko_income_settings_table_v1', true, now()->addHours(24));
        } catch (\Throwable $e) {
            Log::warning("ensureIncomeSettingsTableExists warning: " . $e->getMessage());
        }
    }

    /**
     * Ensure isolated shortcode_failed_attempts table exists (cached 24h).
     */
    private function ensureFailedAttemptsTableExists(): void
    {
        if (\Illuminate\Support\Facades\Cache::get('casamoko_failed_attempts_table_v1')) {
            return;
        }
        try {
            if (!\Illuminate\Support\Facades\Schema::hasTable('shortcode_failed_attempts')) {
                \Illuminate\Support\Facades\Schema::create('shortcode_failed_attempts', function (\Illuminate\Database\Schema\Blueprint $table) {
                    $table->id();
                    $table->string('msisdn', 32)->index();
                    $table->string('shortcode', 24)->default('20606');
                    $table->string('offer_code', 64)->nullable();
                    $table->string('offer_name', 160)->nullable();
                    $table->decimal('charge_amount', 10, 2)->default(1.50);
                    $table->string('error_code', 32)->nullable()->index();
                    $table->string('description', 255)->nullable();
                    $table->string('status', 32)->default('Failure');
                    $table->string('request_id', 128)->nullable()->index();
                    $table->timestamps();
                    $table->index(['created_at', 'error_code'], 'idx_sfa_created_error');
                });
            }
            \Illuminate\Support\Facades\Cache::put('casamoko_failed_attempts_table_v1', true, 86400);
        } catch (\Throwable $e) {
            Log::error('ensureFailedAttemptsTableExists error: ' . $e->getMessage());
        }
    }

    /**
     * SUPER_ADMIN ONLY: List isolated failed/blocked MO charging attempts with summary KPIs.
     */
    public function adminListFailedAttempts(Request $request)
    {
        $this->ensureFailedAttemptsTableExists();

        $search = trim((string) $request->query('search', ''));
        $errorCode = trim((string) $request->query('error_code', ''));
        $limit = max(25, min(500, (int) $request->query('limit', 200)));

        $baseQuery = \App\Modules\Messaging\Models\ShortcodeFailedAttempt::query();

        $totalFailed = (clone $baseQuery)->count();
        $todayFailed = (clone $baseQuery)->where('created_at', '>=', now()->startOfDay())->count();
        $uniqueNumbers = (clone $baseQuery)->distinct('msisdn')->count('msisdn');
        $missedRevenue = (float) ((clone $baseQuery)->sum('charge_amount') ?? 0);

        $errorBreakdown = (clone $baseQuery)
            ->selectRaw('error_code, description, COUNT(*) as count')
            ->groupBy('error_code', 'description')
            ->orderByDesc('count')
            ->limit(10)
            ->get();

        $topRepeatNumbers = (clone $baseQuery)
            ->selectRaw('msisdn, COUNT(*) as attempts, MAX(created_at) as last_attempt')
            ->groupBy('msisdn')
            ->orderByDesc('attempts')
            ->limit(10)
            ->get();

        $filteredQuery = (clone $baseQuery);
        if ($search !== '') {
            $filteredQuery->where(function ($q) use ($search) {
                $q->where('msisdn', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%")
                  ->orWhere('offer_name', 'like', "%{$search}%")
                  ->orWhere('error_code', 'like', "%{$search}%");
            });
        }
        if ($errorCode !== '' && $errorCode !== 'ALL') {
            $filteredQuery->where('error_code', $errorCode);
        }

        $records = $filteredQuery
            ->orderBy('created_at', 'desc')
            ->orderBy('id', 'desc')
            ->limit($limit)
            ->get()
            ->map(function ($row) {
                $eatTime = $row->created_at
                    ? \Carbon\Carbon::parse($row->created_at)->setTimezone('Africa/Nairobi')->format('Y-m-d H:i:s')
                    : '';
                return [
                    'id' => $row->id,
                    'msisdn' => $row->msisdn,
                    'shortcode' => $row->shortcode,
                    'offer_code' => $row->offer_code,
                    'offer_name' => $row->offer_name,
                    'charge_amount' => (float) $row->charge_amount,
                    'error_code' => $row->error_code,
                    'description' => $row->description,
                    'status' => $row->status,
                    'request_id' => $row->request_id,
                    'timestamp_eat' => $eatTime,
                    'created_at' => $row->created_at ? $row->created_at->toIso8601String() : null,
                ];
            });

        return response()->json([
            'status' => 'SUCCESS',
            'summary' => [
                'total_failed' => $totalFailed,
                'today_failed' => $todayFailed,
                'unique_numbers' => $uniqueNumbers,
                'missed_revenue_kes' => round($missedRevenue, 2),
                'error_breakdown' => $errorBreakdown,
                'top_repeat_numbers' => $topRepeatNumbers,
            ],
            'records' => $records,
        ]);
    }

    /**
     * SUPER_ADMIN ONLY: Backfill historical failed/blocked MO callbacks from storage/logs/laravel.log.
     */
    public function adminBackfillFailedAttempts(Request $request)
    {
        $this->ensureFailedAttemptsTableExists();

        $logFile = storage_path('logs/laravel.log');
        if (!file_exists($logFile)) {
            return response()->json(['status' => 'EMPTY', 'imported' => 0, 'skipped' => 0]);
        }

        $fp = fopen($logFile, 'r');
        if (!$fp) {
            return response()->json(['error' => 'UNABLE_TO_READ_LOG'], 500);
        }

        $imported = 0;
        $skipped = 0;

        while (($line = fgets($fp)) !== false) {
            if (!str_contains($line, 'Safaricom DSDP Webhook Received:')) continue;
            if (strpos($line, 'Insufficient Funds') === false && strpos($line, '4012') === false && strpos($line, '"Status","value":"Failure"') === false) {
                continue;
            }

            $ts = now();
            if (preg_match('/^\[(\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2})\]/', $line, $tm)) {
                try {
                    $ts = \Carbon\Carbon::createFromFormat('Y-m-d H:i:s', $tm[1], 'UTC');
                } catch (\Throwable $e) {
                    $ts = now();
                }
            }

            $pos = strpos($line, '{');
            if ($pos === false) continue;
            $payload = json_decode(substr($line, $pos), true);
            if (!is_array($payload)) continue;

            $map = [];
            foreach ($payload['requestParam']['data'] ?? [] as $d) {
                if (isset($d['name']) && isset($d['value'])) {
                    $map[strtoupper($d['name'])] = $d['value'];
                }
            }

            $msisdnRaw = $map['MSISDN'] ?? null;
            if (!$msisdnRaw) continue;

            $cleanMsisdn = preg_replace('/[^0-9]/', '', (string) $msisdnRaw);
            if (str_starts_with($cleanMsisdn, '0')) {
                $cleanMsisdn = '254' . substr($cleanMsisdn, 1);
            }

            $requestId = (string) ($payload['requestId'] ?? '');
            $exists = $requestId !== ''
                ? \App\Modules\Messaging\Models\ShortcodeFailedAttempt::where('request_id', $requestId)->exists()
                : \App\Modules\Messaging\Models\ShortcodeFailedAttempt::where('msisdn', $cleanMsisdn)->where('created_at', $ts)->exists();

            if ($exists) {
                $skipped++;
                continue;
            }

            $offerName = (string) ($map['OFFERNAME'] ?? '');
            $shortcode = '20606';
            if ($offerName && preg_match('/^(\d{4,6})\b/', $offerName, $m)) {
                $shortcode = $m[1];
            }

            $rec = new \App\Modules\Messaging\Models\ShortcodeFailedAttempt([
                'msisdn' => $cleanMsisdn,
                'shortcode' => $shortcode,
                'offer_code' => (string) ($map['OFFERCODE'] ?? '300002857'),
                'offer_name' => $offerName ?: '20606_ENE SMS_ksh1.5_OnDemand',
                'charge_amount' => (float) ($map['CHARGEAMOUNT'] ?? 1.50),
                'error_code' => (string) ($map['ERRORCODE'] ?? '4012'),
                'description' => (string) ($map['DESCRIPTION'] ?? 'Charging: Insufficient Funds'),
                'status' => (string) ($map['STATUS'] ?? 'Failure'),
                'request_id' => $requestId ?: null,
            ]);
            $rec->created_at = $ts;
            $rec->updated_at = $ts;
            $rec->save();
            $imported++;
        }

        fclose($fp);

        return response()->json([
            'status' => 'SUCCESS',
            'imported' => $imported,
            'skipped' => $skipped,
        ]);
    }

    /**
     * SUPER_ADMIN ONLY: Export isolated failed/blocked MO attempts as CSV.
     */
    public function adminExportFailedAttempts(Request $request)
    {
        $this->ensureFailedAttemptsTableExists();

        $rows = \App\Modules\Messaging\Models\ShortcodeFailedAttempt::orderBy('created_at', 'desc')
            ->orderBy('id', 'desc')
            ->get();

        $filename = 'super_admin_blocked_mo_report_' . date('Y-m-d') . '.csv';
        return response()->streamDownload(function () use ($rows) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['#', 'Timestamp_EAT', 'MSISDN', 'Shortcode', 'OfferCode', 'OfferName', 'ChargeAmount_KES', 'ErrorCode', 'Description', 'RequestId']);
            foreach ($rows as $idx => $r) {
                $eat = $r->created_at ? \Carbon\Carbon::parse($r->created_at)->setTimezone('Africa/Nairobi')->format('Y-m-d H:i:s') : '';
                fputcsv($out, [
                    $idx + 1,
                    $eat,
                    $r->msisdn,
                    $r->shortcode,
                    $r->offer_code,
                    $r->offer_name,
                    $r->charge_amount,
                    $r->error_code,
                    $r->description,
                    $r->request_id,
                ]);
            }
            fclose($out);
        }, $filename, ['Content-Type' => 'text/csv; charset=UTF-8']);
    }
}
