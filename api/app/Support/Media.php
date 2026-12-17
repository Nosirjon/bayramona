<?php

namespace App\Support;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

class Media
{
    public static function isRemote(?string $path): bool
    {
        return is_string($path) && preg_match('#^https?://#i', $path) === 1;
    }

    public static function url(?string $path): ?string
    {
        if (! is_string($path) || $path === '') {
            return null;
        }

        if (self::isRemote($path)) {
            return $path;
        }

        return rtrim((string) config('app.url'), '/').'/storage/'.ltrim($path, '/');
    }

    /**
     * @param  list<string>|null  $paths
     * @return list<string>
     */
    public static function urls(?array $paths): array
    {
        return array_values(array_filter(array_map([self::class, 'url'], $paths ?? [])));
    }

    public static function store(UploadedFile $file, string $directory = 'services'): string
    {
        return $file->store($directory, 'public');
    }

    /**
     * Turns a public URL of our own storage back into a disk path; remote URLs give null.
     * `$within` limits the result to one folder, so a user-supplied URL can never point
     * deletion at somebody else's files (e.g. a vendor's service photos).
     */
    public static function storedPath(?string $url, string $within = ''): ?string
    {
        if (! is_string($url) || $url === '') {
            return null;
        }

        $prefix = rtrim((string) config('app.url'), '/').'/storage/';
        $path = str_starts_with($url, $prefix) ? substr($url, strlen($prefix)) : (self::isRemote($url) ? null : ltrim($url, '/'));
        if ($path === null || $path === '' || str_contains($path, '..')) {
            return null;
        }
        if ($within !== '' && ! str_starts_with($path, rtrim($within, '/').'/')) {
            return null;
        }

        return $path;
    }

    public static function deleteIfStored(?string $path): void
    {
        if ($path && ! self::isRemote($path)) {
            Storage::disk('public')->delete($path);
        }
    }

    /**
     * @param  list<string>  $current
     * @param  list<string>  $keep
     * @param  list<UploadedFile>|UploadedFile|null  $uploads
     */
    public static function sync(array $current, array $keep, mixed $uploads, int $max, string $directory): array
    {
        $kept = array_values(array_filter($keep, fn ($path) => in_array($path, $current, true)));

        foreach (array_diff($current, $kept) as $removed) {
            self::deleteIfStored($removed);
        }

        if ($uploads instanceof UploadedFile) {
            $uploads = [$uploads];
        }

        foreach ($uploads ?? [] as $file) {
            if ($file instanceof UploadedFile && $file->isValid()) {
                $kept[] = self::store($file, $directory);
            }
        }

        return array_slice(array_values($kept), 0, $max);
    }
}
