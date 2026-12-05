import { MAX_PARTICIPANTS } from '@/types/protocol';
import type { DevChapter, DevGuideCopy } from './copy';

/** English twin of the developer guide: the same chapters, blocks and diagrams as `copy.ts`. */

const chaptersEn: readonly DevChapter[] = [
  {
    id: 'overview',
    kicker: 'At a glance',
    title: 'Simplicity as the core design choice',
    lead: 'A TeachLoop room lives for one class period. With no accounts and no database, a single process keeps everything in memory — and still reflects 50 simultaneous taps instantly.',
    blocks: [
      {
        kind: 'cards',
        items: [
          {
            icon: 'browser',
            title: 'Frontend',
            body: 'React 19, strict TypeScript and Vite. Tailwind CSS v4 design tokens drive the light and dark themes; every word ships in Japanese and English.',
          },
          {
            icon: 'server',
            title: 'Backend',
            body: 'Python 3.13, Django 5.2 and Django Channels 4 on Daphne (ASGI): REST and WebSocket served by one process.',
          },
          {
            icon: 'memory',
            title: 'State lives in memory',
            body: 'Rooms exist only in the process’s memory. No database, no migrations, no external cache.',
          },
          {
            icon: 'deploy',
            title: 'Deployment',
            body: 'A Render static site (frontend) and one always-on web service (backend). Deploys are manual and outside class hours, so live rooms are never lost.',
          },
        ],
      },
      {
        kind: 'tip',
        tone: 'note',
        title: 'Why exactly one process',
        body: 'Room state and the connection hub share one memory, so a single lock per room keeps it consistent and fan-out is a plain method call. The flip side: never add workers or instances.',
      },
    ],
  },
  {
    id: 'system',
    kicker: 'System architecture',
    title: 'How real-time communication works',
    lead: 'Creating and checking rooms goes over HTTPS; everything during class goes over WebSocket. Both reach the same ASGI process, which reads and writes the in-memory room store.',
    blocks: [
      {
        kind: 'diagram',
        diagram: 'system',
        caption:
          'From the browser to the room store inside one ASGI process. Lines are connections; arrows show how data flows.',
      },
      {
        kind: 'steps',
        items: [
          {
            title: 'Create and check rooms (HTTPS)',
            body: 'POST /api/rooms/ issues a room code and the teacher’s token. Before joining, GET /api/rooms/<code>/ checks that the room exists.',
          },
          {
            title: 'Connect over WebSocket',
            body: 'Within 5 seconds of connecting, the client sends hello and receives welcome plus the first state. That is when its role — teacher or student — is set.',
          },
          {
            title: 'Every change under a lock',
            body: 'Each action is applied inside the room’s asyncio.Lock and, if anything changed, bumps the room’s revision.',
          },
          {
            title: 'Coalesced fan-out',
            body: 'The acting connection gets its state at once; every other connection gets the latest snapshot, coalesced over 40 ms. Unchanged views are not sent again.',
          },
        ],
      },
      {
        kind: 'tip',
        tone: 'tip',
        title: 'Why no channel layer',
        body: 'Under load, Channels’ InMemoryChannelLayer made fan-out cost grow with the square of the connection count. Replacing it with an in-process Hub cut p95 latency from 1.1 s to 0.12 s.',
      },
    ],
  },
  {
    id: 'modules',
    kicker: 'Module map',
    title: 'How backend and frontend line up',
    lead: 'On the Python side, one file per responsibility. The frontend is split into feature slices, and the wire types match one-to-one on both sides.',
    blocks: [
      {
        kind: 'diagram',
        diagram: 'modules',
        caption:
          'Left: backend/classroom/. Right: frontend/src/. The middle lines are connections; the bottom row is the one-to-one type mirror.',
        portraitCaption:
          'Top: backend/classroom/. Below it: frontend/src/. The arrows between them are connections; the bottom pair is the one-to-one type mirror.',
      },
      {
        kind: 'cards',
        items: [
          {
            icon: 'pure',
            title: 'Logic kept in pure functions',
            body: 'matching.py, snapshots.py and summary.py are side-effect-free. Golden fixtures prove the matching gives the same results as the original prototype.',
          },
          {
            icon: 'sync',
            title: 'The protocol changes in one go',
            body: 'protocol.py and types/protocol.ts are always updated in the same change. One side is never left ahead of the other.',
          },
          {
            icon: 'slices',
            title: 'Feature slices',
            body: 'features/ holds landing, join, host, student, demo and guide. Screens load lazily per route, keeping the first load light.',
          },
        ],
      },
    ],
  },
  {
    id: 'lifecycle',
    kicker: 'Class lifecycle',
    title: 'The state machine and a race-free Helper Squad',
    lead: 'A room has only four states. While groups teach each other (MATCHED), unanimous check-off and the Helper Squad relay run.',
    blocks: [
      {
        kind: 'diagram',
        diagram: 'lifecycle',
        caption:
          'Top: how a room moves between states. Bottom: what runs inside MATCHED, all of it inside the room’s lock.',
      },
      {
        kind: 'steps',
        items: [
          {
            title: 'Unanimous check-off',
            body: 'A group is done only when every member still in the room has pressed “We’re done!”. People who left are not counted.',
          },
          {
            title: 'Oldest request first',
            body: 'Groups that call the Helper Squad queue in the order they called. One open offer per group, and one per helper.',
          },
          {
            title: 'Next helper after 15 s',
            body: 'A helper has 15 seconds to accept or pass. On a pass or a timeout, the offer moves to another helper who hasn’t passed on that group.',
          },
          {
            title: 'No await inside the lock',
            body: 'The Helper Squad logic runs inside the room’s lock without ever awaiting, so two helpers can never head to the same group — by construction.',
          },
        ],
      },
      {
        kind: 'tip',
        tone: 'note',
        title: 'The overlay model',
        body: 'A helper who goes to help stays a member of their own group. The visited group’s card only shows a “helping” overlay, so group membership and the statistics never change.',
      },
    ],
  },
  {
    id: 'security',
    kicker: 'Security & privacy',
    title: 'Defense in layers',
    lead: 'Data you never keep can’t leak. On top of that, every request passes several checks, and students receive only what they need.',
    blocks: [
      {
        kind: 'diagram',
        diagram: 'security',
        caption:
          'From top to bottom: the checks a request passes, in order; how data disappears; and the numbers behind speed and stability.',
      },
      {
        kind: 'cards',
        items: [
          {
            icon: 'privacy',
            title: 'Keep no data',
            body: 'No accounts, no email addresses, no database. Records live only in memory and disappear when the room closes, after 12 hours without activity, or on restart.',
          },
          {
            icon: 'key',
            title: 'The teacher’s token',
            body: 'Teacher rights come only from a random 256-bit token issued per room. It is compared in constant time and never logged.',
          },
          {
            icon: 'roles',
            title: 'Role-scoped snapshots',
            body: 'A student receives only their own answer, the class counts and their own group — never other students’ answers.',
          },
          {
            icon: 'limit',
            title: 'Rate limits',
            body: `Per-IP token buckets guard room creation, lookups and unknown codes; each connection has message and chat limits. A room holds up to ${MAX_PARTICIPANTS} people.`,
          },
          {
            icon: 'input',
            title: 'Normalized input',
            body: 'Every input is validated on the server: names and titles NFKC-normalized, chat NFC so it stays as typed, with control, zero-width and bidi-override characters stripped before use.',
          },
          {
            icon: 'output',
            title: 'Safe output',
            body: 'User text is rendered only as React text. Pasted HTML is turned into text in an inert DOM, and CSV cells are escaped so they never run as formulas.',
          },
        ],
      },
    ],
  },
  {
    id: 'performance',
    kicker: 'Performance & UI',
    title: 'A screen that holds steady when 50 people tap at once',
    lead: 'In a classroom, everyone taps at almost the same moment. The server coalesces fan-out, and the screen keeps its layout still while the numbers climb.',
    blocks: [
      {
        kind: 'cards',
        items: [
          {
            icon: 'coalesce',
            title: 'Coalescing and skipping repeats',
            body: 'Change notifications are batched over 40 ms into one send. A connection whose view hasn’t changed since the last send gets nothing.',
          },
          {
            icon: 'bundle',
            title: 'Split by route',
            body: 'Initial JS stays under 150 KB gzipped. The teacher, student, join and guide screens and the QR scanner load only when needed.',
          },
          {
            icon: 'shift',
            title: 'Zero layout shift',
            body: 'Growing lists — lobby names, live counts, calls for the teacher — have fixed heights and scroll inside. Numbers use tabular figures, so nothing jitters as digits change.',
          },
          {
            icon: 'a11y',
            title: 'Readable on every screen',
            body: 'From phones to projectors: WCAG 2.2 AA contrast, full keyboard use, reduced-motion support and safe-area insets.',
          },
        ],
      },
    ],
  },
  {
    id: 'quality',
    kicker: 'Quality & local development',
    title: 'Every check passes first',
    lead: 'Types, lint, formatting, tests and the build are checked the same way on the backend and the frontend. Warnings count as errors.',
    blocks: [
      {
        kind: 'code',
        groups: [
          {
            title: 'Backend (backend/)',
            lines: [
              { cmd: 'python manage.py runserver 8000', note: 'Dev server (no database)' },
              { cmd: 'pytest', note: 'Tests' },
              { cmd: 'ruff check . && ruff format --check .', note: 'Lint and format' },
              { cmd: 'mypy classroom', note: 'Type check (strict)' },
            ],
          },
          {
            title: 'Frontend (frontend/)',
            lines: [
              { cmd: 'npm run dev', note: 'http://localhost:5173' },
              { cmd: 'npm run typecheck && npm run lint', note: 'Types and lint' },
              { cmd: 'npm run test', note: 'Vitest + Testing Library' },
              { cmd: 'npm run format:check && npm run build', note: 'Format and build' },
            ],
          },
        ],
      },
      {
        kind: 'tip',
        tone: 'tip',
        title: 'Japanese and English kept in step by tests',
        body: 'UI copy lives in copy.ts and copy.en.ts; tests check that the keys match and that no Japanese is left in English. The same holds for this guide’s chapters and diagrams.',
      },
    ],
  },
];

export const devGuideCopyEn: DevGuideCopy = {
  documentTitle: 'TeachLoop Developer Guide',
  brandSuffix: 'Developer Guide',
  eyebrow: 'For developers and IT staff',
  title: { top: 'One process,', bottom: 'a whole class in real time.' },
  lead: 'How TeachLoop works, diagram by diagram: the flow of connections and state, how the modules line up, the race-free Helper Squad, and the thinking behind security and performance.',
  pdf: 'Download PDF',
  pdfShort: 'PDF',
  pdfHint: 'A4, print-ready, vector diagrams',
  toc: 'Contents',
  tocAria: 'Developer guide contents',
  chapterNo: (n: number) => `Chapter ${n}`,
  figureNo: (n: number) => `Fig. ${n}`,
  tipLabel: { tip: 'Tip', note: 'Note' },
  expandDiagram: 'View full diagram',
  expandDiagramAria: (n: number) => `View Fig. ${n} full size`,
  copyCommand: (cmd: string) => `Copy ${cmd}`,
  copied: 'Copied',
  backToTop: 'Back to top',
  userGuide: 'User Guide',
  footer: 'TeachLoop Developer Guide',
  printToc: 'In this guide',
  facts: [
    { value: '1', label: 'process' },
    { value: '0', label: 'databases' },
    { value: `${MAX_PARTICIPANTS}`, label: 'people / room' },
    { value: '12 h', label: 'idle, then erased' },
  ],
  diagrams: {
    system: {
      title: 'System and real-time communication architecture',
      desc: 'The browser connects to views.py over HTTPS and to consumers.py over WebSocket. Both run inside one ASGI process (Daphne and Django Channels) and change in-memory rooms in store.py under an asyncio.Lock. hub.py tells every connection about a change, coalesced over 40 ms, and snapshots.py builds a view for each role. There is no database.',
      browser: 'Browser',
      teacher: 'Teacher screen',
      students: `Student phones ×${MAX_PARTICIPANTS}`,
      others: 'Join · demo · guides',
      lazy: 'Lazy-loaded per route',
      httpsSub: 'create · look up',
      process: 'Single process · ASGI server',
      viewsSub: 'Create & look up rooms',
      consumersSub: ['hello → welcome + state', 'Role: teacher | student'],
      hubSub: 'Coalesced fan-out · 40 ms',
      store: 'In-memory room store',
      storeLines: [
        'asyncio.Lock per room',
        'Memory only · no database',
        'Erased after 12 h idle',
        `Up to ${MAX_PARTICIPANTS} people per room`,
      ],
      snapshotsSub: 'Role-scoped views',
      mutate: ['mutate', 'under lock'],
      notify: 'rev+1 → notify',
      view: 'view',
      footnote: 'No database · no channel layer · always exactly one process',
    },
    modules: {
      title: 'Backend and frontend module map',
      desc: 'backend/classroom/ holds views.py, consumers.py, hub.py, store.py, matching.py, snapshots.py, validators.py and ratelimit.py; frontend/src/ holds lib/api.ts, useRoomSocket, the host, student, join, demo and guide features, and components. views.py and lib/api.ts talk over HTTPS, consumers.py and useRoomSocket over WebSocket, and protocol.py mirrors types/protocol.ts one-to-one.',
      backendSub: 'Python 3.13 · mypy strict',
      frontendSub: 'React 19 · TypeScript strict',
      sub: {
        hub: 'Fan-out to sockets',
        views: 'REST endpoints',
        store: 'Rooms, rules, locks',
        consumers: 'WebSocket & roles',
        matching: 'Matching',
        snapshots: 'Role-scoped views',
        validators: 'Validate & normalize',
        ratelimit: 'Token buckets',
        api: 'REST client',
        join: 'Join flow',
        socket: 'Reconnecting socket',
        host: 'Teacher screen',
        student: 'Student screen',
        demo: '30 simulated students',
        guide: 'Guides & PDFs',
        components: 'UI, chat, groups',
        protocolPy: 'Messages & types',
        protocolTs: 'Mirror of protocol.py',
      },
      mirror: 'Mirrored 1:1',
      mirrorSub: 'Both updated in one change',
      legendPure: 'Pure functions (no side effects)',
      legendContract: 'Wire contract',
      legendLazy: 'Lazy-loaded route',
    },
    lifecycle: {
      title: 'Class state machine and the Helper Squad flow',
      desc: 'A room starts in WAITING (lobby), moves to ANSWERING when class starts, and to MATCHED when groups are matched. From MATCHED it can rematch, go to ANSWERING for the next question, or end in ENDED; ending and reset are possible from any state, and reset returns to WAITING. Inside MATCHED, a group is done when every present member has checked off, and Helper Squad requests are offered oldest first to one ready helper at a time, moving to the next helper after 15 seconds.',
      status: {
        WAITING: 'Lobby',
        ANSWERING: 'Answering',
        MATCHED: 'Teaching',
        ENDED: 'Ended',
      },
      start: 'Start',
      match: 'Match',
      end: 'End class',
      next: 'Next question',
      rematch: 'Rematch',
      reset: 'Reset',
      anyState: '“End class” and “Reset” work from any state',
      inside: 'Inside MATCHED',
      unanimous: 'Unanimous check-off',
      unanimousLines: [
        'Done latches once every',
        'member still in the room checks',
        'Members who left don’t count',
      ],
      squad: 'Helper Squad relay (inside room.lock)',
      queue: 'Calling groups',
      queueSub: 'Oldest first',
      offered: 'Reply in 15 s',
      helping: 'Visiting',
      standby: 'Ready',
      accept: 'Accept',
      pick: 'One at random',
      decline: ['Pass · timeout', '→ next helper'],
      finish: 'Done helping',
      guarantee: 'One offer per group · one per helper · no await inside the lock',
    },
    security: {
      title: 'Security, privacy and performance design',
      desc: 'A request passes an origin check, rate limits, validation and normalization, a role check, the room lock and role-scoped safe output, in that order. Data exists only in memory from the moment a room is created, is never written to a database, disappears when the room closes or after 12 hours idle, and is all gone on restart. Fan-out is coalesced over 40 ms, p95 latency is 0.12 s, initial JS is under 150 KB and layout shift is zero.',
      laneRequest: 'Request path',
      laneData: 'Data lifecycle',
      laneSpeed: 'Speed & stability',
      stages: [
        { title: 'Origin check', lines: ['Allow-list only'] },
        { title: 'Rate limits', lines: ['Per IP & socket'] },
        { title: 'Validate', lines: ['NFKC / NFC', 'Strip controls'] },
        { title: 'Role check', lines: ['Teacher token', 'Constant-time'] },
        { title: 'Room lock', lines: ['asyncio.Lock'] },
        { title: 'Safe output', lines: ['Per-role view', 'Text-only render'] },
      ],
      milestones: [
        { title: 'Room created', sub: 'In memory only' },
        { title: 'During class', sub: 'Never in a DB' },
        { title: 'Close · 12 h idle', sub: 'Erased automatically' },
        { title: 'Restart', sub: 'Everything is gone' },
      ],
      metrics: [
        { value: '40 ms', label: 'Coalescing window' },
        { value: '0.12 s', label: 'p95 latency (with Hub)' },
        { value: '≤ 150 KB', label: 'Initial JS (gzip)' },
        { value: '0', label: 'Layout shift' },
      ],
    },
  },
  chapters: chaptersEn,
};
