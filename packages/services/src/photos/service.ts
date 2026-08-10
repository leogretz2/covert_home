import { photosRepository, PhotosRepository } from './repository';
import type { NewPhoto, Photo } from './types';

export interface DownloadedPhoto {
  mls_image_id: string;
  blob_id: string;
}

export class PhotosService {
  constructor(private readonly repo: PhotosRepository = photosRepository) {}

  // Photos for a listing, ordered by display position.
  listForListing(mlsId: string): Photo[] {
    return this.repo.getByListing(mlsId);
  }

  // Resolve a single photo by listing + image id (used by the image route).
  getByImageId(mlsId: string, imageId: string): Photo | undefined {
    return this.repo.getByImageId(mlsId, imageId);
  }

  // Photos for the listing still awaiting classification (room_type IS NULL).
  listUnclassified(mlsId: string): Photo[] {
    return this.repo.getUnclassifiedByListing(mlsId);
  }

  // Persists the model's room-type classification for a photo.
  setRoomType(mlsId: string, imageId: string, roomType: string): void {
    this.repo.updateRoomType(mlsId, imageId, roomType);
  }

  // Reconciles the DB rows with the desired image set: deletes removed photos,
  // reorders existing ones, and inserts the newly downloaded ones.
  sync(mlsId: string, desiredImageIds: string[], downloaded: DownloadedPhoto[]): void {
    const now = new Date().toISOString();
    const existing = this.repo.getByListing(mlsId);
    const existingIds = existing.map((photo) => photo.mls_image_id);

    this.repo.removeNotIn(mlsId, desiredImageIds);

    for (const photo of existing) {
      const newPosition = desiredImageIds.indexOf(photo.mls_image_id);
      if (newPosition >= 0 && newPosition !== photo.position) {
        this.repo.updatePosition(mlsId, photo.mls_image_id, newPosition);
      }
    }

    const existingIdSet = new Set(existingIds);
    const toInsert: NewPhoto[] = downloaded
      .filter((photo) => !existingIdSet.has(photo.mls_image_id))
      .map((photo) => ({
        mls_id: mlsId,
        mls_image_id: photo.mls_image_id,
        blob_id: photo.blob_id,
        position: desiredImageIds.indexOf(photo.mls_image_id),
        synced_at: now,
      }));

    this.repo.insertMany(toInsert);
  }
}

export const photosService = new PhotosService();
