<?php

namespace Tests\Feature;

use App\Models\Document;
use App\Models\DocumentCategory;
use App\Models\User;
use Tests\TestCase;

class DocumentApiTest extends TestCase
{
    public function test_employee_can_upload_metadata_and_delete_own_document(): void
    {
        $employee = User::factory()->create();
        $otherEmployee = User::factory()->create();
        $category = DocumentCategory::factory()->create();

        $createResponse = $this->postJson('/api/v1/documents', [
            'title' => 'Architecture Overview',
            'file_name' => 'architecture.pdf',
            'file_url' => 'https://cdn.teamboard.test/documents/architecture.pdf',
            'mime_type' => 'application/pdf',
            'file_size' => 204800,
            'category_id' => $category->id,
        ], $this->authHeaders($employee));

        $createResponse->assertCreated()
            ->assertJsonPath('data.title', 'Architecture Overview')
            ->assertJsonPath('data.uploaded_by.id', $employee->id);

        $docId = $createResponse->json('data.id');

        // Another employee cannot delete it
        $this->deleteJson("/api/v1/documents/{$docId}", [], $this->authHeaders($otherEmployee))
            ->assertForbidden();

        // Uploader can delete own document
        $this->deleteJson("/api/v1/documents/{$docId}", [], $this->authHeaders($employee))
            ->assertNoContent();
    }

    public function test_admin_can_delete_any_document(): void
    {
        $admin = User::factory()->admin()->create();
        $document = Document::factory()->create();

        $this->deleteJson("/api/v1/documents/{$document->id}", [], $this->authHeaders($admin))
            ->assertNoContent();
    }

    public function test_viewer_has_read_only_access_to_documents(): void
    {
        $viewer = User::factory()->viewer()->create();
        $document = Document::factory()->create();
        $category = DocumentCategory::factory()->create();

        $this->getJson('/api/v1/documents', $this->authHeaders($viewer))->assertOk();
        $this->getJson("/api/v1/documents/{$document->id}", $this->authHeaders($viewer))->assertOk();

        $this->postJson('/api/v1/documents', [
            'title' => 'Blocked',
            'file_name' => 'blocked.pdf',
            'file_url' => 'https://cdn.teamboard.test/blocked.pdf',
            'mime_type' => 'application/pdf',
            'file_size' => 1024,
            'category_id' => $category->id,
        ], $this->authHeaders($viewer))->assertForbidden();
    }
}
