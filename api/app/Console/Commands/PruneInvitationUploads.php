<?php

namespace App\Console\Commands;

use App\Models\Invitation;
use App\Support\Media;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

/**
 * Removes cover photos and music that were uploaded but never attached to an invitation
 * (the user closed the studio without saving), once they are older than a day.
 */
class PruneInvitationUploads extends Command
{
    protected $signature = 'invitations:prune-uploads {--hours=24 : Keep files newer than this}';

    protected $description = 'Delete invitation uploads that no invitation references';

    public function handle(): int
    {
        $disk = Storage::disk('public');
        $keepNewerThan = now()->subHours((int) $this->option('hours'))->getTimestamp();

        $referenced = Invitation::query()
            ->whereNotNull('cover_image')
            ->orWhereNotNull('music_url')
            ->get(['cover_image', 'music_url'])
            ->flatMap(fn (Invitation $item) => [
                Media::storedPath($item->cover_image, Invitation::UPLOAD_DIR),
                Media::storedPath($item->music_url, Invitation::UPLOAD_DIR),
            ])
            ->filter()
            ->flip();

        $removed = 0;
        foreach ($disk->allFiles(Invitation::UPLOAD_DIR) as $path) {
            if ($referenced->has($path) || $disk->lastModified($path) > $keepNewerThan) {
                continue;
            }
            $disk->delete($path);
            $removed++;
        }

        $this->info("Removed {$removed} orphan upload(s).");

        return self::SUCCESS;
    }
}
