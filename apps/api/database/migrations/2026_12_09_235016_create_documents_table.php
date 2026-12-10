<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('documents', function (Blueprint $table) {
            $table->ulid('id')->primary();
            $table->string('title');
            $table->string('file_name');
            $table->string('file_url');
            $table->string('mime_type');
            $table->unsignedBigInteger('file_size');
            $table->foreignUlid('category_id')->constrained('document_categories')->restrictOnDelete();
            $table->foreignUlid('uploaded_by_id')->constrained('users')->cascadeOnDelete();
            $table->timestamps();

            $table->index('category_id');
            $table->index('created_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('documents');
    }
};
