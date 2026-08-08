import { photosService } from '@house-listings/services';
import blobStorage from '@house-listings/blob-storage';

interface Props {
  params: Promise<{ id: string; imageId: string }>;
}

// Serves a single listing image from blob storage by resolving the photo row.
export async function GET(_request: Request, { params }: Props): Promise<Response> {
  const { id, imageId } = await params;

  const photo = photosService.getByImageId(id, imageId);
  if (!photo) {
    return Response.json({ error: 'Photo not found' }, { status: 404 });
  }

  try {
    const { data, mimeType } = await blobStorage.get(photo.blob_id);
    return new Response(data, {
      headers: {
        'Content-Type': mimeType,
        'Cache-Control': 'public, max-age=300',
      },
    });
  } catch {
    return Response.json({ error: 'Unable to load listing image' }, { status: 404 });
  }
}
