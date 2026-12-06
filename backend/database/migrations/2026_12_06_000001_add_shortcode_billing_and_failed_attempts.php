<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('incoming_messages')) {
            Schema::table('incoming_messages', function (Blueprint $table) {
                if (!Schema::hasColumn('incoming_messages', 'offer_code')) {
                    $table->string('offer_code', 64)->nullable();
                }
                if (!Schema::hasColumn('incoming_messages', 'offer_name')) {
                    $table->string('offer_name', 160)->nullable();
                }
                if (!Schema::hasColumn('incoming_messages', 'is_billable')) {
                    $table->boolean('is_billable')->nullable()->index();
                }
            });
        }

        if (!Schema::hasTable('shortcode_failed_attempts')) {
            Schema::create('shortcode_failed_attempts', function (Blueprint $table) {
                $table->id();
                $table->string('msisdn', 32)->index();
                $table->string('shortcode', 24)->default('20606');
                $table->string('offer_code', 64)->nullable();
                $table->string('offer_name', 160)->nullable();
                $table->decimal('charge_amount', 10, 2)->default(1.50);
                $table->string('error_code', 32)->default('4012')->index();
                $table->string('description', 255)->nullable();
                $table->string('status', 64)->default('Failure');
                $table->string('request_id', 96)->nullable()->unique();
                $table->timestamp('occurred_at')->useCurrent()->index();
                $table->timestamps();
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('incoming_messages')) {
            Schema::table('incoming_messages', function (Blueprint $table) {
                $cols = [];
                if (Schema::hasColumn('incoming_messages', 'offer_code')) $cols[] = 'offer_code';
                if (Schema::hasColumn('incoming_messages', 'offer_name')) $cols[] = 'offer_name';
                if (Schema::hasColumn('incoming_messages', 'is_billable')) $cols[] = 'is_billable';
                if (!empty($cols)) {
                    $table->dropColumn($cols);
                }
            });
        }

        Schema::dropIfExists('shortcode_failed_attempts');
    }
};
