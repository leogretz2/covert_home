'use client';

import { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';

interface Photo {
  mls_id: string;
  mls_image_id: string;
  room_type: string | null;
}

interface Props {
  photos: Photo[];
  address: string;
}

// Local copy of the classification enum so the client bundle doesn't pull in
// the db-backed services package. Keep in sync with
// packages/services/src/photos/room-types.ts.
const ROOM_TYPES = ['exterior', 'kitchen', 'living_room', 'dining_room', 'bedroom', 'bathroom', 'other'] as const;

const LABELS: Record<string, string> = {
  exterior: 'Exterior',
  kitchen: 'Kitchen',
  living_room: 'Living Room',
  dining_room: 'Dining Room',
  bedroom: 'Bedroom',
  bathroom: 'Bathroom',
  other: 'Other',
};

function imageUrl(mlsId: string, imageId: string): string {
  return `/api/listings/${encodeURIComponent(mlsId)}/images/${encodeURIComponent(imageId)}`;
}

export function RoomTypeFilter({ photos, address }: Props) {
  const [active, setActive] = useState<string>('all');

  const counts = useMemo(() => {
    const result: Record<string, number> = { all: photos.length };
    for (const roomType of ROOM_TYPES) result[roomType] = 0;
    for (const photo of photos) {
      if (photo.room_type) result[photo.room_type] = (result[photo.room_type] ?? 0) + 1;
    }
    return result;
  }, [photos]);

  const visible = useMemo(
    () => (active === 'all' ? photos : photos.filter((photo) => photo.room_type === active)),
    [photos, active],
  );

  const filters = ['all', ...ROOM_TYPES];

  return (
    <div className="mb-8">
      <div className="flex flex-wrap gap-2">
        {filters.map((roomType) => (
          <button
            key={roomType}
            type="button"
            onClick={() => setActive(roomType)}
            className={cn(
              'rounded-md px-3 py-1 text-sm transition-colors',
              active === roomType
                ? 'bg-foreground text-background'
                : 'bg-muted text-muted-foreground hover:bg-muted/70',
            )}
          >
            {roomType === 'all' ? 'All' : LABELS[roomType]} ({counts[roomType] ?? 0})
          </button>
        ))}
      </div>

      {visible.length > 0 ? (
        <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((photo) => (
            <div key={photo.mls_image_id} className="relative overflow-hidden rounded-xl">
              <img
                src={imageUrl(photo.mls_id, photo.mls_image_id)}
                alt={`Photo of ${address}`}
                className="h-auto w-full object-cover"
                style={{ aspectRatio: '2/1' }}
              />
              {photo.room_type && (
                <span className="absolute bottom-2 left-2 rounded bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                  {LABELS[photo.room_type]}
                </span>
              )}
            </div>
          ))}
        </div>
      ) : (
        <div
          className="mt-4 w-full rounded-xl bg-muted flex items-center justify-center"
          style={{ aspectRatio: '2/1' }}
        >
          <span className="text-muted-foreground">No photos</span>
        </div>
      )}
    </div>
  );
}