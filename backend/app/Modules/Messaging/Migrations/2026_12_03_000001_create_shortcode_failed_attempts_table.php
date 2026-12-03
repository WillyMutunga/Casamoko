<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Create isolated table for Super Admin tracking of failed/blocked MO charging attempts.
     */
    public function up(): void
    {
        if (!Schema::hasTable('shortcode_failed_attempts')) {
            Schema::create('shortcode_failed_attempts', function (Blueprint $table) {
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
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('shortcode_failed_attempts');
    }
};
