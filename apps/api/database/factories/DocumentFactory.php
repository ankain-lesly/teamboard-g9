<?php

namespace Database\Factories;

use App\Models\Document;
use App\Models\DocumentCategory;
use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Document>
 */
class DocumentFactory extends Factory
{
    public function definition(): array
    {
        $slug = fake()->slug(2);

        return [
            'title' => fake()->sentence(4),
            'file_name' => $slug.'.pdf',
            'file_url' => 'https://cdn.teamboard.test/documents/'.$slug.'.pdf',
            'mime_type' => 'application/pdf',
            'file_size' => fake()->numberBetween(1024, 5_242_880),
            'category_id' => DocumentCategory::factory(),
            'uploaded_by_id' => User::factory(),
        ];
    }
}
