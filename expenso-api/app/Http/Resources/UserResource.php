<?php

namespace App\Http\Resources;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

class UserResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id'                => $this->id,
            'name'              => $this->name,
            'email'             => $this->email,
            'role'              => $this->role->value,
            'is_active'         => $this->is_active,
            'family_id'         => $this->family_id,
            'email_verified_at' => $this->email_verified_at?->toISOString(),
            'family'            => $this->whenLoaded('family', fn () => [
                'id'     => $this->family->id,
                'name'   => $this->family->name,
                'status' => $this->family->status->value,
            ]),
            'created_at'        => $this->created_at?->toISOString(),
            'updated_at'        => $this->updated_at?->toISOString(),
        ];
    }
}
