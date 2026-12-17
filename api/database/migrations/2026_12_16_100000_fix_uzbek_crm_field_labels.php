<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

/** Uzbek labels of three request fields read wrong; rows changed in the admin are left alone. */
return new class extends Migration
{
    private const LABELS = [
        'Berish manzili' => 'Mijozni olib ketish manzili',
        'Yetkazish manzili' => 'Yetkazib berish manzili',
        'Yetkazish vaqti' => 'Yetkazib berish vaqti',
    ];

    public function up(): void
    {
        $this->rename(self::LABELS);
    }

    public function down(): void
    {
        $this->rename(array_flip(self::LABELS));
    }

    private function rename(array $labels): void
    {
        foreach (DB::table('crm_profiles')->get(['id', 'fields']) as $row) {
            $fields = json_decode((string) $row->fields, true);
            if (! is_array($fields)) {
                continue;
            }
            $before = $fields;
            foreach ($fields as &$field) {
                $label = $field['label']['uz'] ?? null;
                if (is_string($label) && isset($labels[$label])) {
                    $field['label']['uz'] = $labels[$label];
                }
            }
            unset($field);
            if ($fields !== $before) {
                DB::table('crm_profiles')->where('id', $row->id)->update(['fields' => json_encode($fields, JSON_UNESCAPED_UNICODE)]);
            }
        }
    }
};