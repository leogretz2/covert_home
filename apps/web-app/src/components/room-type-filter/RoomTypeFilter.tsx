'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
  const [index, setIndex] = useState(0);
  const [imageFailed, setImageFailed] = useState(false);
  const touchStartX = useRef<number | null>(null);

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

  // Reset to the first photo whenever the filter changes (or photos change).
  useEffect(() => {
    setIndex(0);
    setImageFailed(false);
  }, [active, photos]);

  const current = visible[index];
  const currentUrl = current
    ? imageUrl(current.mls_id, current.mls_image_id)
    : undefined;

  const goTo = useCallback(
    (next: number) => {
      if (visible.length === 0) return;
      setImageFailed(false);
      setIndex((next + visible.length) % visible.length);
    },
    [visible.length],
  );

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    touchStartX.current = e.clientX;
  };
  const onPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (touchStartX.current === null) return;
    const delta = e.clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(delta) > 40) goTo(index + (delta < 0 ? 1 : -1));
  };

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
        <div
          className="mt-4 overflow-hidden rounded-xl bg-muted select-none"
          onPointerDown={onPointerDown}
          onPointerUp={onPointerUp}
        >
          <div className="relative flex items-center justify-center" style={{ aspectRatio: '2/1' }}>
            {current && !imageFailed ? (
              <img
                key={current.mls_image_id}
                src={currentUrl}
                alt={`Photo of ${address}`}
                className="h-full w-full object-cover"
                onError={() => setImageFailed(true)}
              />
            ) : (
              <span className="text-muted-foreground">No photo</span>
            )}

            {current?.room_type && (
              <span className="absolute bottom-2 left-2 rounded bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                {LABELS[current.room_type]}
              </span>
            )}

            <button
              type="button"
              aria-label="Previous photo"
              onClick={() => goTo(index - 1)}
              className="absolute left-2 flex h-8 w-8 items-center justify-center rounded-full bg-muted text-muted-foreground hover:bg-muted/70"
            >
              ‹
            </button>
            <button
              type="button"
              aria-label="Next photo"
              onClick={() => goTo(index + 1)}
              className="absolute right-2 flex h-8 w-8 items-center justify-center rounded-full bg-muted text-muted-foreground hover:bg-muted/70"
            >
              ›
            </button>

            <span className="absolute top-2 right-2 rounded bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
              {index + 1}/{visible.length}
            </span>
          </div>

          <div className="flex items-center justify-center gap-1.5 py-2">
            {visible.map((photo, i) => (
              <button
                key={photo.mls_image_id}
                type="button"
                aria-label={`Go to photo ${i + 1}`}
                onClick={() => {
                  setImageFailed(false);
                  setIndex(i);
                }}
                className={cn(
                  'h-2 w-2 rounded-full transition-colors',
                  i === index ? 'bg-foreground' : 'bg-muted-foreground/40 hover:bg-muted-foreground/70',
                )}
              />
            ))}
          </div>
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