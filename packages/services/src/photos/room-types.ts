// Canonical set of room classifications the model may output. Kept as a
// constant (not a TS enum) so values are usable at runtime and in the
// structured-outputs schema.
export const ROOM_TYPES = [
  'exterior',
  'kitchen',
  'living_room',
  'dining_room',
  'bedroom',
  'bathroom',
  'home_office',
  'backyard',
  'other',
] as const;

export type RoomType = (typeof ROOM_TYPES)[number];