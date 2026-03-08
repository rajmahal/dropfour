const CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // no confusable chars (0/O, 1/I)

export function generateRoomId(existingIds: Set<string>): string {
  let id: string;
  do {
    id = Array.from({ length: 6 }, () => CHARS[Math.floor(Math.random() * CHARS.length)]).join('');
  } while (existingIds.has(id));
  return id;
}
