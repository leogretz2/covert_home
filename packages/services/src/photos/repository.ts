import { db, photos } from '@house-listings/db';
import { and, eq, isNull, notInArray, sql } from 'drizzle-orm';
import type { NewPhoto, Photo } from './types';

export class PhotosRepository {
  getByListing(mlsId: string): Photo[] {
    return db
      .select()
      .from(photos)
      .where(eq(photos.mls_id, mlsId))
      .orderBy(photos.position)
      .all();
  }

  getByImageId(mlsId: string, imageId: string): Photo | undefined {
    return db
      .select()
      .from(photos)
      .where(and(eq(photos.mls_id, mlsId), eq(photos.mls_image_id, imageId)))
      .get();
  }

  // Photos for the listing that have not been classified yet (NULL room_type).
  getUnclassifiedByListing(mlsId: string): Photo[] {
    return db
      .select()
      .from(photos)
      .where(and(eq(photos.mls_id, mlsId), isNull(photos.room_type)))
      .orderBy(photos.position)
      .all();
  }

  updateRoomType(mlsId: string, imageId: string, roomType: string): void {
    db.update(photos)
      .set({ room_type: roomType })
      .where(and(eq(photos.mls_id, mlsId), eq(photos.mls_image_id, imageId)))
      .run();
  }

  insertMany(rows: NewPhoto[]): void {
    if (rows.length === 0) return;
    db.insert(photos).values(rows).run();
  }

  // Deletes photos for the listing whose image id is no longer desired.
  removeNotIn(mlsId: string, keepImageIds: string[]): void {
    db.delete(photos)
      .where(
        and(
          eq(photos.mls_id, mlsId),
          keepImageIds.length > 0
            ? notInArray(photos.mls_image_id, keepImageIds)
            : sql`1 = 1`,
        ),
      )
      .run();
  }

  updatePosition(mlsId: string, imageId: string, position: number): void {
    db.update(photos)
      .set({ position })
      .where(and(eq(photos.mls_id, mlsId), eq(photos.mls_image_id, imageId)))
      .run();
  }
}

export const photosRepository = new PhotosRepository();
