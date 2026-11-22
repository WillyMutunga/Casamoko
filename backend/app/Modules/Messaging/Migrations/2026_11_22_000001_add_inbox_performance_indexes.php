<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Log;

return new class extends Migration
{
    /**
     * Run the migrations to optimize live broadcast Shortcode Inbox queries.
     */
    public function up(): void
    {
        $indexes = [
            ['table' => 'incoming_messages', 'columns' => ['client_account_id', 'is_deleted', 'id'], 'name' => 'idx_im_client_deleted_id'],
            ['table' => 'incoming_messages', 'columns' => ['is_deleted', 'id'], 'name' => 'idx_im_deleted_id'],
            ['table' => 'incoming_messages', 'columns' => ['is_deleted', 'is_read', 'id'], 'name' => 'idx_im_deleted_read_id'],
            ['table' => 'incoming_messages', 'columns' => ['msisdn', 'id'], 'name' => 'idx_im_msisdn_id'],
            ['table' => 'message_records', 'columns' => ['is_deleted', 'id'], 'name' => 'idx_mr_deleted_id'],
            ['table' => 'message_records', 'columns' => ['msisdn_hash', 'is_deleted', 'id'], 'name' => 'idx_mr_hash_deleted_id'],
        ];

        foreach ($indexes as $idx) {
            try {
                Schema::table($idx['table'], function (Blueprint $table) use ($idx) {
                    $table->index($idx['columns'], $idx['name']);
                });
            } catch (\Throwable $e) {
                Log::info("Skipping index {$idx['name']} on {$idx['table']}: " . $e->getMessage());
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $indexes = [
            ['table' => 'incoming_messages', 'name' => 'idx_im_client_deleted_id'],
            ['table' => 'incoming_messages', 'name' => 'idx_im_deleted_id'],
            ['table' => 'incoming_messages', 'name' => 'idx_im_deleted_read_id'],
            ['table' => 'incoming_messages', 'name' => 'idx_im_msisdn_id'],
            ['table' => 'message_records', 'name' => 'idx_mr_deleted_id'],
            ['table' => 'message_records', 'name' => 'idx_mr_hash_deleted_id'],
        ];

        foreach ($indexes as $idx) {
            try {
                Schema::table($idx['table'], function (Blueprint $table) use ($idx) {
                    $table->dropIndex($idx['name']);
                });
            } catch (\Throwable $e) {
                // Ignore if index does not exist
            }
        }
    }
};
