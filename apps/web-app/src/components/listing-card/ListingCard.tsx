'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { Listing } from '@house-listings/services';

function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(price);
}

interface Props {
  listing: Listing;
}

export function ListingCard({ listing }: Props) {
  const [imageId, setImageId] = useState<string>();
  const [imageFailed, setImageFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();

    async function loadImageId() {
      try {
        const response = await fetch(`/api/listings/${encodeURIComponent(listing.mls_id)}/images`, {
          signal: controller.signal,
        });
        if (!response.ok) return;

        const data = (await response.json()) as { imageIds?: string[] };
        setImageId(data.imageIds?.[0]);
      } catch {
        if (!controller.signal.aborted) setImageFailed(true);
      }
    }

    loadImageId();
    return () => controller.abort();
  }, [listing.mls_id]);

  const imageUrl = imageId
    ? `/api/listings/${encodeURIComponent(listing.mls_id)}/images/${encodeURIComponent(imageId)}`
    : undefined;

  return (
    <Link href={`/listings/${listing.mls_id}`}>
      <Card className="cursor-pointer overflow-hidden transition-shadow hover:shadow-md">
        <div className="relative aspect-[4/3] w-full bg-muted flex items-center justify-center">
          {imageUrl && !imageFailed ? (
            <img
              src={imageUrl}
              alt={`Photo of ${listing.address}`}
              className="h-full w-full object-cover"
              onError={() => setImageFailed(true)}
            />
          ) : (
            <span className="text-sm text-muted-foreground">No photo</span>
          )}
          {listing.status === 'pending' && (
            <Badge
              variant="outline"
              className="absolute bottom-3 right-3 text-xs rounded-full bg-amber-50 border-amber-400 text-amber-700 shadow-sm"
            >
              Pending
            </Badge>
          )}
        </div>
        <CardContent className="p-4">
          <p className="font-semibold text-foreground truncate">{listing.address}</p>
          <p className="text-sm text-muted-foreground truncate">
            {listing.neighborhood}, {listing.city}
          </p>
          <p className="mt-2 text-lg font-bold text-foreground">
            {formatPrice(listing.price)}
          </p>
          <div className="mt-1 flex items-center gap-2 text-sm text-muted-foreground">
            <span>{listing.beds} bd</span>
            <span>·</span>
            <span>{listing.baths} ba</span>
            <span>·</span>
            <span>{listing.sqft.toLocaleString()} sqft</span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}
