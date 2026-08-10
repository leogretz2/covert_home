import { createLogger } from '@house-listings/logger';
import { listingsService, photosService } from '@house-listings/services';
import blobStorage from '@house-listings/blob-storage';
import { classifyPhotoBlob, UNREADABLE_IMAGE } from '../../classifiers/photo-classifier';
import { mlsApi } from '../../mls-api';
import type { Job } from '../queue';

interface ListingJobData {
  mls_id: string;
}

const log = createLogger('listing-processor');

// True when the stored and remote image-id lists match in count and order.
function sameImageIds(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((id, i) => id === b[i]);
}

export async function processListingJob(job: Job<ListingJobData>): Promise<void> {
  const { mls_id } = job.data;
  log.log(`Fetching listing ${mls_id}...`);

  const listing = await mlsApi.getListing(mls_id);

  listingsService.upsert({
    mls_id: listing.mls_id,
    status: listing.status,
    address: listing.address,
    city: listing.city,
    state: listing.state,
    zip: listing.zip,
    neighborhood: listing.neighborhood,
    price: listing.price,
    beds: listing.beds,
    baths: listing.baths,
    sqft: listing.sqft,
    lot_sqft: listing.lot_sqft,
    year_built: listing.year_built,
    property_type: listing.property_type,
    description: listing.description,
    listed_at: listing.listed_at,
    updated_at: listing.updated_at,
  });

  log.log(`Upserted: ${listing.address}`);

  await syncPhotos(mls_id);

  await classifyPhotos(mls_id);
}

// Downloads the listing's images into blob storage and reconciles the photos
// table. Skips entirely when the image list is unchanged; a failed download is
// logged but does not abort the rest of the sync.
async function syncPhotos(mlsId: string): Promise<void> {
  const imageIds = await mlsApi.listImageIds(mlsId);
  const existingIds = photosService.listForListing(mlsId).map((photo) => photo.mls_image_id);

  if (sameImageIds(existingIds, imageIds)) {
    log.log(`Photos for ${mlsId} unchanged, skipping`);
    return;
  }

  const existingIdSet = new Set(existingIds);
  const added = imageIds.filter((id) => !existingIdSet.has(id));
  log.log(`Photos for ${mlsId}: ${added.length} new, syncing...`);

  const downloaded: { mls_image_id: string; blob_id: string }[] = [];
  for (const imageId of added) {
    try {
      const { data, contentType } = await mlsApi.getImage(mlsId, imageId);
      const blobId = await blobStorage.put(Buffer.from(data), contentType);
      downloaded.push({ mls_image_id: imageId, blob_id: blobId });
    } catch (err) {
      log.error(`Failed to download image ${imageId} for ${mlsId}:`, err);
    }
  }

  photosService.sync(mlsId, imageIds, downloaded);
  log.log(`Synced ${downloaded.length} photo(s) for ${mlsId}`);
}

// Classifies any photos for the listing whose room_type is still NULL. Each
// image is read back from blob storage and sent to the vision model; a
// failure is logged and left NULL so a later run retries it.
async function classifyPhotos(mlsId: string): Promise<void> {
  const unclassified = photosService.listUnclassified(mlsId);
  log.log(`Photos for ${mlsId}: ${unclassified.length} to classify`);

  for (const photo of unclassified) {
    try {
      const roomType = await classifyPhotoBlob(photo.blob_id);
      if (roomType === UNREADABLE_IMAGE) {
        log.log(`Image ${photo.mls_image_id} for ${mlsId} not a decodable image, skipping`);
        continue;
      }
      if (roomType) {
        photosService.setRoomType(mlsId, photo.mls_image_id, roomType);
        log.log(`Classified ${mlsId}/${photo.mls_image_id}: ${roomType}`);
      }
    } catch (err) {
      log.error(`Failed to classify image ${photo.mls_image_id} for ${mlsId}:`, err);
    }
  }
}
