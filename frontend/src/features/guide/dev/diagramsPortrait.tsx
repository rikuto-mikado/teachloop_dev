import { useLang } from '@/lib/i18n';
import { devGuideCopy, type DiagramName } from './copy';
import { Arrow, Box, Check, DiagramSvg, Label, LaneTitle } from './diagramKit';

/**
 * The four architecture diagrams re-composed for portrait phones: the same boxes, arrows
 * and words as the wide layouts (`diagrams.tsx`), stacked top to bottom in a 340-unit
 * viewBox that a phone shows at about 1:1, so 12–16 unit text reads as 12–16 px. Flows run
 * downwards; a return path runs up a side rail with its label set along the rail.
 */
export function PortraitDiagram({ name }: { name: DiagramName }) {
  switch (name) {
    case 'system':
      return <SystemPortrait />;
    case 'modules':
      return <ModulesPortrait />;
    case 'lifecycle':
      return <LifecyclePortrait />;
    case 'security':
      return <SecurityPortrait />;
  }
}

const W = 340;

/**
 * "A ・ B ・ C" / "A · B · C" → one line each (a phone can't fit the whole sentence), each
 * starting with a capital in English.
 */
function parts(text: string): string[] {
  return text.split(/\s[・·]\s/).map((part) => part.charAt(0).toUpperCase() + part.slice(1));
}

function Lines({
  lines,
  y,
  tone = 'fill-muted',
}: {
  lines: readonly string[];
  y: number;
  tone?: string;
}) {
  return lines.map((line, i) => (
    <text
      key={line}
      x={W / 2}
      y={y + i * 18}
      textAnchor="middle"
      fontSize={12}
      fontWeight={700}
      className={tone}
    >
      {line}
    </text>
  ));
}

// ------------------------------------------------------------------------------ 1. system

function SystemPortrait() {
  const c = devGuideCopy.diagrams.system;
  const lang = useLang();
  const mutate = c.mutate.join(lang === 'ja' ? '' : ' ');
  const notes = parts(c.footnote);
  const devices = [
    { title: c.teacher, mono: 'features/host' },
    { title: c.students, mono: 'features/student' },
    { title: c.others, mono: 'join · demo · guide' },
  ];
  // Process boxes share one column; the left rail carries the socket in and the hub's
  // notification back, the right rail the writes into the store.
  const x = 40;
  const w = 280;
  const mid = x + w / 2;
  return (
    <DiagramSvg width={W} height={1100 + notes.length * 2} title={c.title} desc={c.desc}>
      {/* Browser */}
      <rect
        x={4}
        y={4}
        width={332}
        height={272}
        rx={16}
        strokeWidth={1.5}
        className="fill-brand-soft stroke-brand"
      />
      <text x={18} y={30} fontSize={16} fontWeight={800} className="fill-brand-ink">
        {c.browser}
      </text>
      <text x={18} y={49} fontSize={11.5} fontWeight={600} className="fill-ink-2 font-mono">
        React 19 · TypeScript · Vite · Tailwind v4
      </text>
      {devices.map((d, i) => (
        <Box
          key={d.mono}
          x={16}
          y={62 + i * 52}
          w={308}
          h={46}
          title={d.title}
          titleSize={13.5}
          lines={[{ mono: d.mono }]}
          lineSize={12}
        />
      ))}
      <Box
        x={16}
        y={218}
        w={308}
        h={46}
        tone="mint"
        title={c.lazy}
        titleSize={13.5}
        lines={[{ mono: 'React.lazy · import()' }]}
        lineSize={12}
      />

      {/* Browser ⇄ process */}
      <Arrow d="M20 278 V492 H38" both width={2.5} />
      <Label x={32} y={302} anchor="start" size={13} tone="ink">
        WebSocket
      </Label>
      <Label x={32} y={319} anchor="start" size={12} mono>
        wss://
      </Label>
      <Arrow d={`M${mid} 278 V358`} both />
      <Label x={mid + 10} y={302} anchor="start" size={13} tone="ink">
        HTTPS
      </Label>
      <Label x={mid + 10} y={319} anchor="start" size={12}>
        {c.httpsSub}
      </Label>

      {/* One process */}
      <rect
        x={8}
        y={336}
        width={328}
        height={690}
        rx={18}
        strokeWidth={1.5}
        strokeDasharray="7 6"
        fill="none"
        className="stroke-line-strong"
      />
      <Box
        x={x}
        y={360}
        w={w}
        h={78}
        title="views.py"
        mono
        lines={[c.viewsSub, { mono: 'POST · GET /api/rooms/' }]}
      />
      <Box
        x={x}
        y={466}
        w={w}
        h={84}
        title="consumers.py"
        mono
        lines={[{ mono: c.consumersSub[0] ?? '' }, c.consumersSub[1] ?? '']}
      />
      <Box
        x={x}
        y={586}
        w={w}
        h={96}
        tone="mint"
        title="snapshots.py"
        mono
        lines={[c.snapshotsSub, { mono: 'teacher_view()' }, { mono: 'student_view()' }]}
      />
      <Arrow d={`M${mid} 584 V552`} tone="mint" />
      <Label x={mid + 10} y={572} anchor="start" size={12} tone="mint">
        {c.view}
      </Label>
      <Box
        x={x}
        y={718}
        w={w}
        h={140}
        tone="mint"
        title="store.py"
        mono
        subtitle={c.store}
        lines={c.storeLines.map((l) => `· ${l}`)}
      />
      <Box x={x} y={894} w={w} h={72} tone="brand" title="hub.py" mono lines={[c.hubSub]} />

      {/* Writes: views and consumers into the store, under the room's lock (right rail). */}
      <path
        d="M320 508 H330"
        fill="none"
        strokeWidth={2}
        strokeLinecap="round"
        className="stroke-mint"
      />
      <Arrow d="M320 399 H330 V740 H322" tone="mint" />
      <Label x={330} y={652} size={11.5} tone="mint" rotate={-90}>
        {mutate}
      </Label>
      {/* Store → hub → every socket (left rail). */}
      <Arrow d={`M${mid} 860 V892`} />
      <Label x={mid + 10} y={880} anchor="start" size={12.5} tone="brand">
        {c.notify}
      </Label>
      <Arrow d="M40 930 H20 V532 H38" />
      <Label x={20} y={745} size={11.5} weight={600} tone="brand" mono rotate={-90}>
        on_changed
      </Label>

      <text x={24} y={996} fontSize={12.5} fontWeight={800} className="fill-muted">
        {c.process}
      </text>
      <text x={24} y={1014} fontSize={11.5} fontWeight={600} className="fill-muted font-mono">
        Daphne · Django Channels 4
      </text>

      <Lines lines={notes} y={1054} />
    </DiagramSvg>
  );
}

// ----------------------------------------------------------------------------- 2. modules

const COL = [14, 176] as const;
const MOD_W = 150;
const MOD_H = 56;

function ModulesPortrait() {
  const c = devGuideCopy.diagrams.modules;
  const s = c.sub;
  type Mod = readonly [title: string, sub: string, tone?: 'mint' | 'lazy'];
  const grid = (top: number, rows: readonly (readonly [Mod, Mod])[]) =>
    rows.flatMap((row, r) =>
      row.map(([title, sub, tone], col) => (
        <Box
          key={title}
          x={COL[col] ?? 0}
          y={top + r * 64}
          w={MOD_W}
          h={MOD_H}
          tone={tone === 'mint' ? 'mint' : 'plain'}
          dashed={tone === 'lazy'}
          center
          title={title}
          mono
          titleSize={13.5}
          lines={[sub]}
          lineSize={11.5}
        />
      )),
    );
  const legend = [
    { label: c.legendPure, className: 'fill-mint-soft stroke-mint', dashed: false },
    { label: c.legendContract, className: 'fill-brand-soft stroke-brand', dashed: false },
    { label: c.legendLazy, className: 'fill-surface stroke-faint', dashed: true },
  ];
  // The wire connects the two columns' meeting rows: views.py / consumers.py at the bottom
  // of the backend, lib/api.ts / useRoomSocket.ts at the top of the frontend.
  const wire = COL.map((x) => x + MOD_W / 2);
  return (
    <DiagramSvg width={W} height={956} title={c.title} desc={c.desc}>
      {[
        { y: 4, title: 'backend/classroom/', sub: c.backendSub },
        { y: 374, title: 'frontend/src/', sub: c.frontendSub },
      ].map((side) => (
        <g key={side.title}>
          <rect
            x={4}
            y={side.y}
            width={332}
            height={314}
            rx={16}
            strokeWidth={1.5}
            className="fill-surface-2 stroke-line"
          />
          <text
            x={18}
            y={side.y + 28}
            fontSize={15}
            fontWeight={800}
            className="fill-ink font-mono"
          >
            {side.title}
          </text>
          <text x={18} y={side.y + 46} fontSize={12} fontWeight={600} className="fill-muted">
            {side.sub}
          </text>
        </g>
      ))}
      {grid(62, [
        [
          ['hub.py', s.hub],
          ['store.py', s.store],
        ],
        [
          ['matching.py', s.matching, 'mint'],
          ['snapshots.py', s.snapshots, 'mint'],
        ],
        [
          ['validators.py', s.validators],
          ['ratelimit.py', s.ratelimit],
        ],
        [
          ['views.py', s.views],
          ['consumers.py', s.consumers],
        ],
      ])}
      {grid(432, [
        [
          ['lib/api.ts', s.api],
          ['useRoomSocket.ts', s.socket],
        ],
        [
          ['features/host', s.host, 'lazy'],
          ['features/student', s.student, 'lazy'],
        ],
        [
          ['features/join', s.join, 'lazy'],
          ['features/demo', s.demo, 'lazy'],
        ],
        [
          ['features/guide', s.guide, 'lazy'],
          ['components/', s.components],
        ],
      ])}

      {[
        { x: wire[0] ?? 0, label: 'HTTPS · JSON', w: 104 },
        { x: wire[1] ?? 0, label: 'WebSocket · JSON', w: 132 },
      ].map((link) => (
        <g key={link.label}>
          <Arrow d={`M${link.x} 320 V372`} tone="mint" both />
          {/* A pill over the line: the line never shows between the words. */}
          <rect
            x={link.x - link.w / 2}
            y={335}
            width={link.w}
            height={22}
            rx={11}
            strokeWidth={1}
            className="fill-surface stroke-line"
          />
          <text
            x={link.x}
            y={350}
            textAnchor="middle"
            fontSize={12}
            fontWeight={700}
            className="fill-ink-2"
          >
            {link.label}
          </text>
        </g>
      ))}

      <Box
        x={4}
        y={712}
        w={332}
        h={58}
        tone="brand"
        title="protocol.py"
        mono
        titleSize={15}
        lines={[s.protocolPy]}
        lineSize={12}
      />
      <Arrow d="M40 772 V814" both width={3} />
      <Label x={56} y={790} anchor="start" size={13} tone="brand">
        {c.mirror}
      </Label>
      <Label x={56} y={807} anchor="start" size={12}>
        {c.mirrorSub}
      </Label>
      <Box
        x={4}
        y={816}
        w={332}
        h={58}
        tone="brand"
        title="types/protocol.ts"
        mono
        titleSize={15}
        lines={[s.protocolTs]}
        lineSize={12}
      />

      {legend.map((item, i) => (
        <g key={item.label}>
          <rect
            x={8}
            y={898 + i * 22 - 11}
            width={14}
            height={14}
            rx={3}
            strokeWidth={1.5}
            strokeDasharray={item.dashed ? '4 3' : undefined}
            className={item.className}
          />
          <text x={30} y={898 + i * 22} fontSize={12.5} fontWeight={600} className="fill-ink-2">
            {item.label}
          </text>
        </g>
      ))}
    </DiagramSvg>
  );
}

// --------------------------------------------------------------------------- 3. lifecycle

const STATES = [
  { key: 'WAITING', y: 16, tone: 'plain' },
  { key: 'ANSWERING', y: 128, tone: 'brand' },
  { key: 'MATCHED', y: 240, tone: 'mint' },
  { key: 'ENDED', y: 352, tone: 'muted' },
] as const;

function LifecyclePortrait() {
  const c = devGuideCopy.diagrams.lifecycle;
  const guarantee = parts(c.guarantee);
  const sx = 70;
  const sw = 160;
  const mid = sx + sw / 2;
  // The Helper Squad relay: the queue → offer → visit column, with the standby pool beside.
  const col = { x: 28, w: 140 };
  const cmid = col.x + col.w / 2;
  const standby = { x: 204, w: 108, y: 840 };
  const frameBottom = 1052 + guarantee.length * 18;
  return (
    <DiagramSvg width={W} height={frameBottom + 12} title={c.title} desc={c.desc}>
      {STATES.map((st) => (
        <Box
          key={st.key}
          x={sx}
          y={st.y}
          w={sw}
          h={60}
          tone={st.tone}
          center
          title={st.key}
          mono
          titleSize={15}
          lines={[c.status[st.key]]}
          lineSize={13}
        />
      ))}
      <Arrow d={`M${mid} 78 V126`} />
      <Label x={mid + 10} y={106} anchor="start" size={12}>
        {c.start}
      </Label>
      <Arrow d={`M${mid} 190 V238`} tone="mint" />
      <Label x={mid + 10} y={218} anchor="start" size={12}>
        {c.match}
      </Label>
      <Arrow d={`M${mid} 302 V350`} tone="muted" />
      <Label x={mid + 10} y={330} anchor="start" size={12}>
        {c.end}
      </Label>
      {/* MATCHED → ANSWERING (next question), on the right */}
      <Arrow d="M232 262 C 300 262, 300 168, 232 168" />
      <Label x={240} y={144} anchor="start" size={12} tone="brand">
        {c.next}
      </Label>
      {/* MATCHED ↺ (rematch), on the left */}
      <Arrow d="M68 258 C 30 258, 30 288, 68 288" tone="mint" />
      <Label x={40} y={318} size={12} tone="mint">
        {c.rematch}
      </Label>
      {/* ENDED → WAITING (reset), up the left edge */}
      <Arrow d="M68 382 H8 V46 H68" tone="muted" dashed />
      <Label x={16} y={104} anchor="start" size={12}>
        {c.reset}
      </Label>
      <Label x={W / 2} y={440} size={11.5} weight={600}>
        {c.anyState}
      </Label>

      {/* Inside MATCHED */}
      <rect
        x={4}
        y={462}
        width={332}
        height={frameBottom - 462}
        rx={18}
        strokeWidth={1.5}
        strokeDasharray="7 6"
        fill="none"
        className="stroke-mint"
      />
      <Label x={20} y={467} anchor="start" size={13} tone="mint">
        {c.inside}
      </Label>

      {/* Unanimous check-off */}
      <rect
        x={14}
        y={484}
        width={312}
        height={196}
        rx={14}
        strokeWidth={1.5}
        className="fill-surface-2 stroke-line"
      />
      <text x={30} y={512} fontSize={15} fontWeight={800} className="fill-ink">
        {c.unanimous}
      </text>
      {[60, 116, 172].map((cx) => (
        <g key={cx}>
          <circle
            cx={cx}
            cy={556}
            r={22}
            strokeWidth={1.5}
            className="fill-mint-soft stroke-mint"
          />
          <Check cx={cx} cy={556} />
        </g>
      ))}
      <Arrow d="M200 556 H236" tone="mint" />
      <rect
        x={240}
        y={538}
        width={66}
        height={36}
        rx={18}
        strokeWidth={1.5}
        className="fill-mint-soft stroke-mint"
      />
      <text
        x={273}
        y={561}
        textAnchor="middle"
        fontSize={13.5}
        fontWeight={800}
        className="fill-mint-ink font-mono"
      >
        done
      </text>
      <text x={30} y={612} fontSize={13} fontWeight={500} className="fill-ink-2">
        {c.unanimousLines[0]}
      </text>
      <text x={30} y={631} fontSize={13} fontWeight={500} className="fill-ink-2">
        {c.unanimousLines[1]}
      </text>
      <text x={30} y={662} fontSize={12.5} fontWeight={700} className="fill-muted">
        {c.unanimousLines[2]}
      </text>

      {/* Helper Squad relay */}
      <rect
        x={14}
        y={696}
        width={312}
        height={frameBottom - 14 - 696}
        rx={14}
        strokeWidth={1.5}
        className="fill-surface-2 stroke-line"
      />
      <text x={30} y={724} fontSize={14} fontWeight={800} className="fill-ink">
        {c.squad}
      </text>
      <Box
        x={col.x}
        y={744}
        w={col.w}
        h={56}
        center
        title={c.queue}
        titleSize={13.5}
        lines={[c.queueSub]}
        lineSize={12}
      />
      <Box
        x={col.x}
        y={840}
        w={col.w}
        h={56}
        tone="brand"
        center
        title="offered"
        mono
        titleSize={14.5}
        lines={[c.offered]}
        lineSize={12}
      />
      <Box
        x={col.x}
        y={936}
        w={col.w}
        h={56}
        tone="mint"
        center
        title="helping"
        mono
        titleSize={14.5}
        lines={[c.helping]}
        lineSize={12}
      />
      <Box
        x={standby.x}
        y={standby.y}
        w={standby.w}
        h={56}
        center
        title="standby"
        mono
        titleSize={14.5}
        lines={[c.standby]}
        lineSize={12}
      />
      <Arrow d={`M${cmid} 802 V838`} />
      <Arrow d={`M${cmid} 898 V934`} tone="mint" />
      <Label x={cmid + 10} y={920} anchor="start" size={12} tone="mint">
        {c.accept}
      </Label>
      <Arrow d="M202 860 H170" />
      <Label x={standby.x + standby.w / 2} y={830} size={12} tone="brand">
        {c.pick}
      </Label>
      <Arrow d="M170 884 H202" tone="muted" dashed />
      <Label x={208} y={914} anchor="start" size={11.5}>
        {c.decline[0]}
      </Label>
      <Label x={208} y={930} anchor="start" size={11.5}>
        {c.decline[1]}
      </Label>
      <Arrow d="M170 964 H300 V898" tone="mint" />
      <Label x={235} y={956} size={12} tone="mint">
        {c.finish}
      </Label>
      <Lines lines={guarantee} y={1024} tone="fill-mint-ink" />
    </DiagramSvg>
  );
}

// ---------------------------------------------------------------------------- 4. security

function SecurityPortrait() {
  const c = devGuideCopy.diagrams.security;
  const stage = (i: number) => 48 + i * 58;
  const milestone = (i: number) => 474 + i * 48;
  const last = c.stages.length - 1;
  return (
    <DiagramSvg width={W} height={910} title={c.title} desc={c.desc}>
      {/* 1. Request path: a numbered spine, top to bottom */}
      <LaneTitle y={8}>{c.laneRequest}</LaneTitle>
      {c.stages.map((st, i) => {
        const y = stage(i);
        const end = i === last;
        return (
          <g key={st.title}>
            {i < last ? (
              <Arrow
                d={`M22 ${y + 38} V${stage(i + 1) + 12}`}
                tone={i + 1 === last ? 'mint' : 'brand'}
              />
            ) : null}
            <rect
              x={44}
              y={y}
              width={292}
              height={50}
              rx={12}
              strokeWidth={1.5}
              className={end ? 'fill-mint-soft stroke-mint' : 'fill-brand-soft stroke-brand'}
            />
            <circle cx={22} cy={y + 25} r={11} className={end ? 'fill-mint-ink' : 'fill-brand'} />
            <text
              x={22}
              y={y + 29.5}
              textAnchor="middle"
              fontSize={12.5}
              fontWeight={800}
              className="tnum fill-canvas"
            >
              {i + 1}
            </text>
            <text
              x={58}
              y={y + 21}
              fontSize={13.5}
              fontWeight={800}
              className={end ? 'fill-mint-ink' : 'fill-brand-ink'}
            >
              {st.title}
            </text>
            <text x={58} y={y + 39} fontSize={12} fontWeight={600} className="fill-ink-2">
              {st.lines.join(' · ')}
            </text>
          </g>
        );
      })}

      <line x1={4} y1={404} x2={336} y2={404} strokeWidth={1} className="stroke-line" />

      {/* 2. Data lifecycle: a timeline */}
      <LaneTitle y={420}>{c.laneData}</LaneTitle>
      <Arrow
        d={`M22 ${milestone(0)} V${milestone(c.milestones.length - 1) + 30}`}
        tone="mint"
        width={3}
      />
      {c.milestones.map((m, i) => {
        const cy = milestone(i);
        const end = i >= 2;
        return (
          <g key={m.title}>
            <circle
              cx={22}
              cy={cy}
              r={9}
              strokeWidth={3}
              className={end ? 'fill-surface stroke-mint' : 'fill-surface stroke-brand'}
            />
            <text x={44} y={cy + 5} fontSize={13.5} fontWeight={800} className="fill-ink">
              {m.title}
            </text>
            <text
              x={336}
              y={cy + 5}
              textAnchor="end"
              fontSize={12}
              fontWeight={600}
              className={end ? 'fill-mint-ink' : 'fill-muted'}
            >
              {m.sub}
            </text>
          </g>
        );
      })}

      <line x1={4} y1={664} x2={336} y2={664} strokeWidth={1} className="stroke-line" />

      {/* 3. Speed & stability: a 2 × 2 of figures */}
      <LaneTitle y={680}>{c.laneSpeed}</LaneTitle>
      {c.metrics.map((m, i) => {
        const x = i % 2 === 0 ? 4 : 174;
        const y = 720 + Math.floor(i / 2) * 96;
        return (
          <g key={m.label}>
            <rect
              x={x}
              y={y}
              width={162}
              height={86}
              rx={14}
              strokeWidth={1.5}
              className="fill-surface stroke-line-strong"
            />
            <text
              x={x + 14}
              y={y + 44}
              fontSize={26}
              fontWeight={800}
              className="tnum fill-brand-ink"
            >
              {m.value}
            </text>
            <text x={x + 14} y={y + 70} fontSize={11.5} fontWeight={600} className="fill-muted">
              {m.label}
            </text>
          </g>
        );
      })}
    </DiagramSvg>
  );
}
