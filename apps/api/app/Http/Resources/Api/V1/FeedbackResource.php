<?php

namespace App\Http\Resources\Api\V1;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Feedback */
class FeedbackResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'category' => $this->category,
            'subject' => $this->subject,
            'message' => $this->message,
            'submitted_by_id' => $this->submitted_by_id,
            'created_at' => $this->created_at,
        ];
    }
}
