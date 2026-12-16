<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('events', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->string('title', 160);
            $table->text('description')->nullable();
            $table->string('location')->nullable();
            $table->timestamp('starts_at');
            $table->timestamp('ends_at')->nullable();
            $table->foreignUlid('department_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignUlid('created_by_id')->constrained('users')->cascadeOnDelete();
            $table->timestamps();

            $table->index(['starts_at', 'department_id']);
            $table->index('created_by_id');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('events');
    }
};
