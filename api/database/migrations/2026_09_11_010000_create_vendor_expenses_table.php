<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('vendor_expenses', function (Blueprint $table) {
            $table->id();
            $table->foreignId('vendor_id')->constrained()->cascadeOnDelete();
            $table->date('date');
            $table->string('category', 32)->default('staff'); // staff|rent|other
            $table->string('title', 160);
            $table->unsignedBigInteger('amount');
            $table->string('note', 255)->nullable();
            $table->timestamps();

            $table->index(['vendor_id', 'date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('vendor_expenses');
    }
};
