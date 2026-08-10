import { notFound } from 'next/navigation';
import { listingsService, photosService } from '@house-listings/services';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { KeyStats } from '@/components/key-stats/KeyStats';
import { PropertyDetails } from '@/components/property-details/PropertyDetails';
import { RoomTypeFilter } from '@/components/room-type-filter/RoomTypeFilter';

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ id: string }>;
}

function formatPrice(price: number): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(price);
}

export default async function ListingDetailPage({ params }: Props) {
  const { id } = await params;
  const listing = listingsService.getById(id);
  if (!listing) notFound();

  const photos = photosService.listForListing(id);

  return (
    <div className="p-8 max-w-4xl">
      {/* Listing images */}
      <RoomTypeFilter photos={photos} address={listing.address} />

      {/* Header */}
      <div className="mb-2 flex items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-foreground">{listing.address}</h1>
          <p className="mt-1 text-muted-foreground">
            {listing.neighborhood}, {listing.city}, {listing.state} {listing.zip}
          </p>
        </div>
        {listing.status === 'pending' && (
          <Badge variant="outline" className="shrink-0 rounded-full bg-amber-50 border-amber-400 text-amber-700">
            Pending
          </Badge>
        )}
      </div>

      <p className="text-3xl font-bold text-foreground mb-6">{formatPrice(listing.price)}</p>

      <Separator className="mb-6" />
      <KeyStats listing={listing} />
      <PropertyDetails listing={listing} />
      <Separator className="mb-6" />

      {/* Description */}
      <div>
        <h2 className="text-lg font-semibold text-foreground mb-3">About this home</h2>
        <p className="text-muted-foreground leading-relaxed">{listing.description}</p>
      </div>
    </div>
  );
}
