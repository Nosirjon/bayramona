<?php

namespace App\Support;

use Illuminate\Http\JsonResponse;

class ApiResponse
{
    public static function ok(mixed $data = null, int $status = 200): JsonResponse
    {
        return response()->json([
            'ok' => true,
            'data' => $data,
        ], $status);
    }

    /**
     * @param  array<string, mixed>|null  $fields
     */
    public static function fail(string $code, string $message, int $status = 422, ?array $fields = null): JsonResponse
    {
        $error = [
            'code' => $code,
            'message' => $message,
        ];

        if ($fields) {
            $error['fields'] = $fields;
        }

        return response()->json([
            'ok' => false,
            'error' => $error,
        ], $status);
    }
}
