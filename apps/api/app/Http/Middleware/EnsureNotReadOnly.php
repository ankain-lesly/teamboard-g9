<?php

namespace App\Http\Middleware;

use App\Enums\UserRole;
use App\Http\Responses\ApiResponse;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureNotReadOnly
{
    /**
     * Block mutating requests for read-only Viewer accounts.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        if (
            $user
            && $user->role === UserRole::VIEWER
            && ! in_array($request->method(), ['GET', 'HEAD', 'OPTIONS'], true)
        ) {
            return ApiResponse::error(
                'Access Restricted: Viewer accounts have read-only access and cannot modify data.',
                403,
            );
        }

        return $next($request);
    }
}
