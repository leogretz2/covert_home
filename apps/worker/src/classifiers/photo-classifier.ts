import { ROOM_TYPES, type RoomType } from '@house-listings/services';
import blobStorage from '@house-listings/blob-storage';
import { config } from '../config';

interface ClassifyResult {
  room_type: string;
}

function isRoomType(value: string): value is RoomType {
  return (ROOM_TYPES as readonly string[]).includes(value);
}

// Sentinel returned when the blob is not a decodable image, so the caller can
// leave room_type NULL and retry on a later run instead of guessing.
export const UNREADABLE_IMAGE = Symbol('unreadable-image');

// Classifies a single photo blob via a vision model, constrained by a
// structured-outputs json_schema enum. Returns undefined when the model cannot
// be reached or its answer is not a known room type, and UNREADABLE_IMAGE when
// the blob isn't a decodable image.
export async function classifyPhotoBlob(blobId: string): Promise<RoomType | undefined | typeof UNREADABLE_IMAGE> {
  const { data, mimeType } = await blobStorage.get(blobId);

  // Only send decodable images to the model. An unknown/mislabeled blob would
  // produce a garbage classification, so bail and let it be retried later.
  if (!mimeType.startsWith('image/')) {
    return UNREADABLE_IMAGE;
  }

  const imageDataUrl = `data:${mimeType};base64,${data.toString('base64')}`;

  const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${config.openRouterApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: config.openRouterModel,
      messages: [
        {
          role: 'system',
          content:
            'You classify photos from a residential home-listing website to help home buyers. ' +
            'Examine the photo and choose the single best category. Pick the most specific ' +
            'category that fits; use "other" only when the photo clearly matches none of the ' +
            'listed categories.',
        },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text:
                'Classify this listing photo into one of: ' +
                'exterior (outside of the home, facade or grounds), ' +
                'kitchen (cooking area: counters, cabinets, appliances), ' +
                'living_room (seating/lounge area: sofas, chairs), ' +
                'dining_room (dining table with chairs), ' +
                'bedroom (bed as the focus), ' +
                'bathroom (toilet, shower, tub, or sink), ' +
                'other (hallways, stairs, garages, empty or close-up shots).',
            },
            { type: 'image_url', image_url: { url: imageDataUrl } },
          ],
        },
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'room_type_classification',
          strict: true,
          schema: {
            type: 'object',
            properties: {
              room_type: {
                type: 'string',
                description: 'The room type shown in the listing photo',
                enum: [...ROOM_TYPES],
              },
            },
            required: ['room_type'],
            additionalProperties: false,
          },
        },
      },
    }),
  });

  if (!res.ok) {
    throw new Error(`OpenRouter ${res.status} ${res.statusText}`);
  }

  const body = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = body.choices?.[0]?.message?.content;
  if (!content) throw new Error('OpenRouter returned no content');

  const parsed = JSON.parse(content) as ClassifyResult;
  if (!isRoomType(parsed.room_type)) {
    throw new Error(`Model returned unknown room type: ${parsed.room_type}`);
  }
  return parsed.room_type;
}