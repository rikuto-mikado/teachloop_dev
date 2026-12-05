import { useState } from 'react';
import type { ChatMessageView } from '@/types/protocol';

/**
 * The thread keeps the last messages it saw when the teacher turns chat off, so an open
 * chat goes read-only instead of going blank mid-sentence.
 */
export function useKeptMessages(messages: ChatMessageView[] | null): ChatMessageView[] {
  const [lastKnown, setLastKnown] = useState<ChatMessageView[]>(messages ?? []);
  if (messages && messages !== lastKnown) setLastKnown(messages);
  return messages ?? lastKnown;
}
