import { useCallback, useEffect, useSyncExternalStore } from 'react';
import { sound } from '@/lib/sound';
import { storage } from '@/lib/storage';

/** The device-level sound preference, shared by every component (one source of truth). */
let deviceOn = storage.soundOn();
const listeners = new Set<() => void>();

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/**
 * Sound on/off for this device. `allowed` is the room-level switch (the teacher can
 * silence students' devices); effects play only when both are on.
 */
export function useSoundPreference(allowed = true): { on: boolean; toggle: () => void } {
  const on = useSyncExternalStore(subscribe, () => deviceOn);

  useEffect(() => {
    sound.setEnabled(on && allowed);
  }, [on, allowed]);

  const toggle = useCallback(() => {
    deviceOn = !deviceOn;
    storage.setSoundOn(deviceOn);
    sound.setEnabled(deviceOn && allowed);
    if (deviceOn) {
      sound.unlock();
      sound.play('select'); // confirm with a sound right away
    }
    for (const l of listeners) l();
  }, [allowed]);

  return { on, toggle };
}
