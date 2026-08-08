import { photosService } from '@house-listings/services';

interface Props {
  params: Promise<{ id: string }>;
}

// Lists the image ids synced to blob storage for a listing, in display order.
export async function GET(_request: Request, { params }: Props): Promise<Response> {
  const { id } = await params;

  const photos = photosService.listForListing(id);
  return Response.json({ imageIds: photos.map((photo) => photo.mls_image_id) });
}
