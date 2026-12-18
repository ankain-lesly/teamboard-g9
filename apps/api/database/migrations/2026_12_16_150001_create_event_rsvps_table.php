<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('event_rsvps', function (Blueprint $table) {
            $table->bigIncrements('id');
            $table->foreignUlid('event_id')->constrained()->cascadeOnDelete();
            $table->foreignUlid('user_id')->constrained()->cascadeOnDelete();
            $table->string('status')->default('going');
            $table->timestamps();

            $table->unique(['event_id', 'user_id'], 'event_rsvps_event_user_unique');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('event_rsvps');
    }
};
