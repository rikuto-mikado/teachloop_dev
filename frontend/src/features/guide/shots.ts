// Generated from the guide screenshots (real captures of the app, JA and EN): sizes and
// callout boxes measured on the live page. Re-generate with the screenshots; do not hand-edit.
import type { Lang } from '@/lib/i18n';

export type ShotKind = 'desktop' | 'laptop' | 'phone' | 'crop';

export type ShotName =
  | 'answering'
  | 'calls'
  | 'card-half'
  | 'chat'
  | 'checking'
  | 'choose'
  | 'choose-wide'
  | 'class'
  | 'demo'
  | 'ended'
  | 'invite'
  | 'join'
  | 'landing'
  | 'lobby'
  | 'match'
  | 'match-wide'
  | 'monitor'
  | 'name'
  | 'offer'
  | 'partner'
  | 'peer-wide'
  | 'picker'
  | 'qr'
  | 'recheck'
  | 'squad-details'
  | 'student-lobby'
  | 'summary'
  | 'summary-names'
  | 'visit';

export interface ShotMeta {
  kind: ShotKind;
  /** CSS pixels of the captured area (images are 2x). */
  w: number;
  h: number;
  /** Callout boxes: [left, top, width, height] in % of the image. */
  pins: Readonly<Partial<Record<string, readonly [number, number, number, number]>>>;
}

export const SHOTS: Record<Lang, Record<ShotName, ShotMeta>> = {
  ja: {
    answering: {
      kind: 'desktop',
      w: 1440,
      h: 900,
      pins: {
        stats: [2.5, 16.1, 62.8, 2.2],
        match: [79.7, 11.1, 17.8, 6.2],
        title: [2.5, 12.8, 62.8, 3.1],
      },
    },
    calls: {
      kind: 'crop',
      w: 392,
      h: 499,
      pins: { done: [74.6, 20.4, 13.7, 4], toggle: [81.6, 6.4, 11.2, 4.8] },
    },
    'card-half': { kind: 'crop', w: 270, h: 162, pins: {} },
    chat: { kind: 'phone', w: 375, h: 812, pins: { composer: [3.2, 92.6, 78.7, 5.9] } },
    checking: { kind: 'phone', w: 375, h: 812, pins: { undo: [49.1, 93, 37, 5.4] } },
    choose: {
      kind: 'phone',
      w: 375,
      h: 812,
      pins: {
        ok: [9.6, 44.2, 80.8, 10.8],
        unsure: [9.6, 56.6, 80.8, 10.8],
        help: [9.6, 68.9, 80.8, 10.8],
      },
    },
    'choose-wide': { kind: 'laptop', w: 1280, h: 800, pins: {} },
    class: {
      kind: 'desktop',
      w: 1440,
      h: 900,
      pins: {
        bar: [50, 11.8, 4.9, 1.8],
        next: [75, 28.3, 4.6, 2.1],
        squad: [74.3, 66.7, 23.6, 6.7],
        called: [2.5, 30.1, 16.5, 14.4],
        timer: [77.6, 78.9, 17.3, 2.7],
      },
    },
    demo: { kind: 'desktop', w: 1440, h: 900, pins: { pill: [22.9, 2.2, 1.6, 1.8] } },
    ended: { kind: 'phone', w: 375, h: 812, pins: { helped: [28.8, 15.7, 57.3, 2.8] } },
    invite: { kind: 'phone', w: 375, h: 812, pins: { invite: [13.9, 87, 72.3, 5.4] } },
    join: {
      kind: 'phone',
      w: 375,
      h: 812,
      pins: { code: [36.7, 47.9, 11.4, 7.9], scan: [10.7, 66.1, 78.7, 6.9] },
    },
    landing: {
      kind: 'desktop',
      w: 1440,
      h: 900,
      pins: {
        create: [57.2, 17.2, 31.7, 23],
        join: [57.2, 42.4, 31.7, 23],
        demo: [11.1, 56.6, 25.9, 5.6],
      },
    },
    lobby: {
      kind: 'desktop',
      w: 1440,
      h: 900,
      pins: {
        qr: [11.5, 6.2, 9.3, 4],
        code: [8.6, 1.1, 11.1, 4],
        settings: [72.5, 15.4, 25, 2.7],
        squad: [93.6, 49.2, 3.6, 3.1],
        start: [43.6, 25.7, 22.2, 7.1],
        people: [13.7, 47.3, 6.8, 2.2],
      },
    },
    match: {
      kind: 'phone',
      w: 375,
      h: 812,
      pins: { chat: [9.6, 88.7, 80.8, 8.2], timer: [40.7, 37.7, 9.8, 2.5] },
    },
    'match-wide': {
      kind: 'laptop',
      w: 1280,
      h: 800,
      pins: {
        peer: [4.4, 80.4, 47.8, 7.5],
        call: [4.4, 71.4, 47.8, 7.5],
        chat: [55.9, 86, 34.1, 6],
      },
    },
    monitor: { kind: 'desktop', w: 1440, h: 900, pins: { compose: [24.4, 87.3, 47.2, 5.3] } },
    name: {
      kind: 'phone',
      w: 375,
      h: 812,
      pins: { name: [10.7, 59.1, 78.7, 6.9], enter: [10.7, 71.2, 78.7, 6.9] },
    },
    offer: {
      kind: 'phone',
      w: 375,
      h: 812,
      pins: { go: [4.3, 81.8, 91.5, 7.9], later: [4.3, 91.1, 91.5, 5.9] },
    },
    partner: { kind: 'phone', w: 375, h: 812, pins: {} },
    'peer-wide': {
      kind: 'laptop',
      w: 1280,
      h: 800,
      pins: { coming: [10, 82.4, 34, 2.8], badge: [58.9, 62.6, 3.9, 1.9] },
    },
    picker: {
      kind: 'crop',
      w: 322,
      h: 207,
      pins: { auto: [8.7, 36.8, 85.7, 25.4], four: [30.6, 65.1, 20, 21.3] },
    },
    qr: { kind: 'desktop', w: 1440, h: 900, pins: { full: [50.3, 84.7, 10, 4.9] } },
    recheck: { kind: 'phone', w: 375, h: 812, pins: {} },
    'squad-details': { kind: 'desktop', w: 1440, h: 900, pins: {} },
    'student-lobby': { kind: 'phone', w: 375, h: 812, pins: {} },
    summary: {
      kind: 'desktop',
      w: 1440,
      h: 900,
      pins: { kpi: [4.2, 58.2, 20.2, 1.9], csv: [73.5, 37, 12.3, 4], print: [86.3, 37, 10.9, 4] },
    },
    'summary-names': { kind: 'desktop', w: 1440, h: 900, pins: { toggle: [86.3, 82.5, 10.9, 4] } },
    visit: { kind: 'phone', w: 375, h: 812, pins: { finish: [13.9, 82.6, 72.3, 6.9] } },
  },
  en: {
    answering: {
      kind: 'desktop',
      w: 1440,
      h: 900,
      pins: {
        stats: [66.4, 12.9, 4.2, 1.8],
        match: [79.7, 11.1, 17.8, 6.2],
        title: [2.5, 12.8, 62.8, 3.1],
      },
    },
    calls: {
      kind: 'crop',
      w: 392,
      h: 499,
      pins: { done: [73.7, 20.4, 14.6, 4], toggle: [81.6, 6.4, 11.2, 4.8] },
    },
    'card-half': { kind: 'crop', w: 270, h: 162, pins: {} },
    chat: { kind: 'phone', w: 375, h: 812, pins: { composer: [3.2, 92.6, 78.7, 5.9] } },
    checking: { kind: 'phone', w: 375, h: 812, pins: { undo: [44.6, 92.9, 41.5, 5.4] } },
    choose: {
      kind: 'phone',
      w: 375,
      h: 812,
      pins: {
        ok: [9.6, 43.6, 80.8, 10.8],
        unsure: [9.6, 55.9, 80.8, 12.6],
        help: [9.6, 69.9, 80.8, 10.8],
      },
    },
    'choose-wide': { kind: 'laptop', w: 1280, h: 800, pins: {} },
    class: {
      kind: 'desktop',
      w: 1440,
      h: 900,
      pins: {
        bar: [49.1, 11.8, 6, 1.8],
        next: [75, 28.3, 2.9, 2.1],
        squad: [74.3, 66.7, 23.6, 6.7],
        called: [2.5, 30.1, 16.5, 14.4],
        timer: [77.6, 78.9, 17.9, 2.7],
      },
    },
    demo: { kind: 'desktop', w: 1440, h: 900, pins: { pill: [24.1, 2.2, 2.4, 1.8] } },
    ended: { kind: 'phone', w: 375, h: 812, pins: { helped: [28.8, 8.3, 57.3, 2.8] } },
    invite: { kind: 'phone', w: 375, h: 812, pins: { invite: [13.9, 86.9, 72.3, 5.4] } },
    join: {
      kind: 'phone',
      w: 375,
      h: 812,
      pins: { code: [36.7, 47.9, 11.4, 7.9], scan: [10.7, 66.1, 78.7, 6.9] },
    },
    landing: {
      kind: 'desktop',
      w: 1440,
      h: 900,
      pins: {
        create: [57.2, 17.2, 31.7, 23],
        join: [57.2, 42.4, 31.7, 23],
        demo: [11.1, 56.6, 31.9, 5.6],
      },
    },
    lobby: {
      kind: 'desktop',
      w: 1440,
      h: 900,
      pins: {
        qr: [10.3, 6.2, 10.1, 4],
        code: [9.8, 1.1, 11.1, 4],
        settings: [72.5, 15.4, 25, 2.7],
        squad: [93.6, 49.2, 3.6, 3.1],
        start: [43.6, 25.7, 22.2, 7.1],
        people: [2.8, 19.2, 40.8, 2.2],
      },
    },
    match: {
      kind: 'phone',
      w: 375,
      h: 812,
      pins: { chat: [9.6, 92, 80.8, 8], timer: [42.1, 41, 7, 2.5] },
    },
    'match-wide': {
      kind: 'laptop',
      w: 1280,
      h: 800,
      pins: {
        peer: [4.4, 80.4, 47.8, 7.5],
        call: [4.4, 71.4, 47.8, 7.5],
        chat: [55.9, 86, 34.1, 6],
      },
    },
    monitor: { kind: 'desktop', w: 1440, h: 900, pins: { compose: [24.4, 87.3, 47.2, 5.3] } },
    name: {
      kind: 'phone',
      w: 375,
      h: 812,
      pins: { name: [10.7, 59.1, 78.7, 6.9], enter: [10.7, 71.2, 78.7, 6.9] },
    },
    offer: {
      kind: 'phone',
      w: 375,
      h: 812,
      pins: { go: [4.3, 81.8, 91.5, 7.9], later: [4.3, 91.1, 91.5, 5.9] },
    },
    partner: { kind: 'phone', w: 375, h: 812, pins: {} },
    'peer-wide': {
      kind: 'laptop',
      w: 1280,
      h: 800,
      pins: { coming: [10, 82.4, 34.8, 2.8], badge: [59.4, 62.6, 3.5, 1.9] },
    },
    picker: {
      kind: 'crop',
      w: 322,
      h: 223,
      pins: { auto: [8.7, 34.1, 85.7, 30.9], four: [30.6, 67.7, 20, 19.7] },
    },
    qr: { kind: 'desktop', w: 1440, h: 900, pins: { full: [51, 84.7, 9.4, 4.9] } },
    recheck: { kind: 'phone', w: 375, h: 812, pins: {} },
    'squad-details': { kind: 'desktop', w: 1440, h: 900, pins: {} },
    'student-lobby': { kind: 'phone', w: 375, h: 812, pins: {} },
    summary: {
      kind: 'desktop',
      w: 1440,
      h: 900,
      pins: { kpi: [6.1, 46.4, 41.6, 1.9], csv: [73.3, 37, 10.8, 4], print: [84.7, 37, 12.6, 4] },
    },
    'summary-names': { kind: 'desktop', w: 1440, h: 900, pins: { toggle: [85, 82.5, 12.2, 4] } },
    visit: { kind: 'phone', w: 375, h: 812, pins: { finish: [13.9, 80.6, 72.3, 6.9] } },
  },
};
