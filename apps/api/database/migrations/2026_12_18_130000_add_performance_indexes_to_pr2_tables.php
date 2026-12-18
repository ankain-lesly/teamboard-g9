<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('departments', function (Blueprint $table) {
            $table->index('head_id', 'departments_head_id_index');
        });

        Schema::table('activity_logs', function (Blueprint $table) {
            $table->index(['department_id', 'created_at'], 'activity_logs_department_created_at_index');
        });

        Schema::table('event_rsvps', function (Blueprint $table) {
            $table->index('user_id', 'event_rsvps_user_id_index');
        });
    }

    public function down(): void
    {
        Schema::table('event_rsvps', function (Blueprint $table) {
            $table->dropIndex('event_rsvps_user_id_index');
        });

        Schema::table('activity_logs', function (Blueprint $table) {
            $table->dropIndex('activity_logs_department_created_at_index');
        });

        Schema::table('departments', function (Blueprint $table) {
            $table->dropIndex('departments_head_id_index');
        });
    }
};
