<?php

namespace App\Support;

class Phone
{
    public static function digits(string $value): string
    {
        return preg_replace('/\D+/', '', $value) ?? '';
    }

    public static function localDigits(string $value): string
    {
        $digits = self::digits($value);
        $hasPrefix = str_starts_with(trim($value), '+');

        if ($hasPrefix && str_starts_with($digits, '998')) {
            return substr($digits, 3, 9);
        }

        if (! $hasPrefix && strlen($digits) >= 12 && str_starts_with($digits, '998')) {
            return substr($digits, 3, 9);
        }

        return substr($digits, 0, 9);
    }

    public static function format(string $value): string
    {
        $local = self::localDigits($value);
        if ($local === '') {
            return '';
        }

        $parts = array_filter([
            substr($local, 0, 2),
            substr($local, 2, 3),
            substr($local, 5, 2),
            substr($local, 7, 2),
        ]);

        return '+998 '.implode(' ', $parts);
    }

    public static function e164(string $value): string
    {
        $local = self::localDigits($value);

        return $local === '' ? '' : '998'.$local;
    }

    public static function isValid(string $value): bool
    {
        $digits = self::e164($value);

        return strlen($digits) === 12 && str_starts_with($digits, '998');
    }
}
