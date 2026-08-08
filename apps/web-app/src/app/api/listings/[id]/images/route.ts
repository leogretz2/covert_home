import { mlsApi } from '@/lib/mls-api';

interface Props {
  params: Promise<{ id: string }>;
}

export async function GET(_request: Request, { params }: Props): Promise<Response> {
  const { id } = await params;

  try {
    const imageIds = await mlsApi.listImageIds(id);
    return Response.json({ imageIds });
  } catch {
    return Response.json({ error: 'Unable to load listing images' }, { status: 502 });
  }
}
