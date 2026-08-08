import { mlsApi } from '@/lib/mls-api';

interface Props {
  params: Promise<{ id: string; imageId: string }>;
}

export async function GET(_request: Request, { params }: Props): Promise<Response> {
  const { id, imageId } = await params;

  try {
    const image = await mlsApi.getImage(id, imageId);
    return new Response(image.data, {
      headers: {
        'Content-Type': image.contentType,
        'Cache-Control': 'public, max-age=300',
      },
    });
  } catch {
    return Response.json({ error: 'Unable to load listing image' }, { status: 502 });
  }
}
