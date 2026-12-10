<?php

namespace Tests\Feature;

use App\Models\Document;
use App\Models\DocumentCategory;
use App\Models\EmployeeProfile;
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

    public function test_documents_and_categories_support_counts_uploader_profile_and_filters(): void
    {
        $admin = User::factory()->admin()->create();
        EmployeeProfile::factory()->create([
            'user_id' => $admin->id,
            'first_name' => 'Alex',
            'last_name' => 'Morgan',
        ]);

        $policies = DocumentCategory::factory()->create(['name' => 'Policies']);
        $templates = DocumentCategory::factory()->create(['name' => 'Templates']);

        Document::factory()->create([
            'title' => 'Employee Handbook',
            'file_name' => 'handbook.pdf',
            'mime_type' => 'application/pdf',
            'category_id' => $policies->id,
            'uploaded_by_id' => $admin->id,
        ]);
        Document::factory()->create([
            'title' => 'Budget Sheet',
            'file_name' => 'budget.csv',
            'mime_type' => 'text/csv',
            'category_id' => $templates->id,
            'uploaded_by_id' => $admin->id,
        ]);

        $this->getJson('/api/v1/document-categories', $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonPath('data.0.name', 'Policies')
            ->assertJsonPath('data.0.document_count', 1);

        $this->getJson("/api/v1/documents?category_id={$policies->id}", $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.uploaded_by.profile.first_name', 'Alex');

        $this->getJson('/api/v1/documents?mime_type=sheet', $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Budget Sheet');

        $this->getJson('/api/v1/documents?search=handbook', $this->authHeaders($admin))
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Employee Handbook');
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
