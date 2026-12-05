import { devGuideCopy, type DiagramName } from './copy';
import { Arrow, Box, Check, DiagramSvg, Label, LaneTitle } from './diagramKit';
import { PortraitDiagram } from './diagramsPortrait';
import { WIDE_SIZE } from './logic';

/**
 * The developer guide's four architecture diagrams. `wide` (desktop, tablet, paper, the
 * zoom viewer) is drawn in a 1000-unit viewBox; `portrait` is the same content re-composed
 * top to bottom in 340 units for phones, so labels stay at about their real size instead of
 * shrinking to a third. File, function and status names are code and stay as they are;
 * every other word comes from the copy (JA/EN).
 */
export function Diagram({
  name,
  layout = 'wide',
}: {
  name: DiagramName;
  layout?: 'wide' | 'portrait';
}) {
  if (layout === 'portrait') return <PortraitDiagram name={name} />;
  switch (name) {
    case 'system':
      return <SystemDiagram />;
    case 'modules':
      return <ModulesDiagram />;
    case 'lifecycle':
      return <LifecycleDiagram />;
    case 'security':
      return <SecurityDiagram />;
  }
}

// ------------------------------------------------------------------------------ 1. system

function SystemDiagram() {
  const c = devGuideCopy.diagrams.system;
  return (
    <DiagramSvg
      width={WIDE_SIZE.system.w}
      height={WIDE_SIZE.system.h}
      title={c.title}
      desc={c.desc}
    >
      {/* Browser */}
      <rect
        x={16}
        y={60}
        width={232}
        height={440}
        rx={16}
        strokeWidth={1.5}
        className="fill-brand-soft stroke-brand"
      />
      <text x={32} y={92} fontSize={18} fontWeight={800} className="fill-brand-ink">
        {c.browser}
      </text>
      <text x={32} y={116} fontSize={12.5} fontWeight={600} className="fill-ink-2 font-mono">
        React 19 · TypeScript
      </text>
      <text x={32} y={135} fontSize={12.5} fontWeight={600} className="fill-ink-2 font-mono">
        Vite · Tailwind v4
      </text>
      <Box
        x={32}
        y={156}
        w={200}
        h={58}
        title={c.teacher}
        titleSize={14}
        lines={[{ mono: 'features/host' }]}
        lineSize={12.5}
      />
      <Box
        x={32}
        y={226}
        w={200}
        h={58}
        title={c.students}
        titleSize={14}
        lines={[{ mono: 'features/student' }]}
        lineSize={12.5}
      />
      <Box
        x={32}
        y={296}
        w={200}
        h={58}
        title={c.others}
        titleSize={14}
        lines={[{ mono: 'join · demo · guide' }]}
        lineSize={12.5}
      />
      <Box
        x={32}
        y={400}
        w={200}
        h={70}
        tone="mint"
        title={c.lazy}
        titleSize={13.5}
        lines={[{ mono: 'React.lazy · import()' }]}
        lineSize={12.5}
      />

      {/* One process */}
      <rect
        x={330}
        y={20}
        width={654}
        height={540}
        rx={20}
        strokeWidth={1.5}
        strokeDasharray="7 6"
        fill="none"
        className="stroke-line-strong"
      />
      <Label x={352} y={50} anchor="start" size={13}>
        {c.process}
      </Label>
      <Label x={962} y={50} anchor="end" size={12.5} weight={600} mono>
        Daphne · Django Channels 4
      </Label>

      <Box
        x={360}
        y={80}
        w={240}
        h={96}
        title="views.py"
        mono
        lines={[c.viewsSub, { mono: 'POST · GET /api/rooms/' }]}
      />
      <Box
        x={360}
        y={220}
        w={240}
        h={150}
        title="consumers.py"
        mono
        lines={[{ mono: c.consumersSub[0] ?? '' }, c.consumersSub[1] ?? '']}
      />
      <Box x={360} y={440} w={240} h={90} tone="brand" title="hub.py" mono lines={[c.hubSub]} />
      <Box
        x={700}
        y={80}
        w={262}
        h={230}
        tone="mint"
        title="store.py"
        mono
        subtitle={c.store}
        lines={c.storeLines.map((l) => `· ${l}`)}
      />
      <Box
        x={700}
        y={345}
        w={230}
        h={110}
        tone="mint"
        title="snapshots.py"
        mono
        lines={[c.snapshotsSub, { mono: 'teacher_view()' }, { mono: 'student_view()' }]}
      />

      {/* Browser ⇄ process */}
      <Arrow d="M250 128 H358" both />
      <Label x={304} y={117} size={13} tone="ink">
        HTTPS
      </Label>
      <Label x={304} y={148} size={12}>
        {c.httpsSub}
      </Label>
      <Arrow d="M250 285 H358" both width={2.5} />
      <Label x={304} y={274} size={13} tone="ink">
        WebSocket
      </Label>
      <Label x={304} y={305} size={12} mono>
        wss://
      </Label>

      {/* Inside the process */}
      <Arrow d="M600 128 H698" tone="mint" />
      <Arrow d="M600 262 H698" tone="mint" />
      <Label x={650} y={234} size={11.5} tone="mint">
        {c.mutate[0]}
      </Label>
      <Label x={650} y={249} size={11.5} tone="mint">
        {c.mutate[1]}
      </Label>
      <Arrow d="M700 355 H602" tone="mint" />
      <Label x={650} y={345} size={11.5} tone="mint">
        {c.view}
      </Label>
      <Arrow d="M948 310 V495 H602" />
      <Label x={775} y={489} size={12.5} tone="brand">
        {c.notify}
      </Label>
      <Arrow d="M480 440 V372" />
      <Label x={490} y={411} anchor="start" size={12} weight={600} tone="brand" mono>
        on_changed
      </Label>

      <Label x={500} y={588} size={13.5} tone="muted">
        {c.footnote}
      </Label>
    </DiagramSvg>
  );
}

// ----------------------------------------------------------------------------- 2. modules

const COL = { lOut: 20, lIn: 212, rIn: 608, rOut: 800 } as const;
const ROW = [80, 154, 228, 302] as const;

function ModulesDiagram() {
  const c = devGuideCopy.diagrams.modules;
  const s = c.sub;
  const mod = (
    x: number,
    row: number,
    title: string,
    sub: string,
    tone: 'plain' | 'mint' = 'plain',
    dashed = false,
  ) => (
    <Box
      key={title}
      x={x}
      y={ROW[row] ?? 0}
      w={180}
      h={62}
      tone={tone}
      dashed={dashed}
      title={title}
      mono
      titleSize={14.5}
      lines={[sub]}
      lineSize={12}
    />
  );
  return (
    <DiagramSvg
      width={WIDE_SIZE.modules.w}
      height={WIDE_SIZE.modules.h}
      title={c.title}
      desc={c.desc}
    >
      <text x={20} y={34} fontSize={17} fontWeight={800} className="fill-ink font-mono">
        backend/classroom/
      </text>
      <text x={20} y={56} fontSize={12.5} fontWeight={600} className="fill-muted">
        {c.backendSub}
      </text>
      <text
        x={980}
        y={34}
        textAnchor="end"
        fontSize={17}
        fontWeight={800}
        className="fill-ink font-mono"
      >
        frontend/src/
      </text>
      <text x={980} y={56} textAnchor="end" fontSize={12.5} fontWeight={600} className="fill-muted">
        {c.frontendSub}
      </text>

      {mod(COL.lOut, 0, 'hub.py', s.hub)}
      {mod(COL.lIn, 0, 'views.py', s.views)}
      {mod(COL.lOut, 1, 'store.py', s.store)}
      {mod(COL.lIn, 1, 'consumers.py', s.consumers)}
      {mod(COL.lOut, 2, 'matching.py', s.matching, 'mint')}
      {mod(COL.lIn, 2, 'snapshots.py', s.snapshots, 'mint')}
      {mod(COL.lOut, 3, 'validators.py', s.validators)}
      {mod(COL.lIn, 3, 'ratelimit.py', s.ratelimit)}

      {mod(COL.rIn, 0, 'lib/api.ts', s.api)}
      {mod(COL.rOut, 0, 'features/join', s.join, 'plain', true)}
      {mod(COL.rIn, 1, 'useRoomSocket.ts', s.socket)}
      {mod(COL.rOut, 1, 'features/host', s.host, 'plain', true)}
      {mod(COL.rIn, 2, 'features/student', s.student, 'plain', true)}
      {mod(COL.rOut, 2, 'features/demo', s.demo, 'plain', true)}
      {mod(COL.rIn, 3, 'features/guide', s.guide, 'plain', true)}
      {mod(COL.rOut, 3, 'components/', s.components)}

      <Arrow d="M394 111 H606" tone="mint" both />
      <Label x={500} y={101} tone="ink2">
        HTTPS · JSON
      </Label>
      <Arrow d="M394 185 H606" tone="mint" both />
      <Label x={500} y={175} tone="ink2">
        WebSocket · JSON
      </Label>

      <Box
        x={20}
        y={386}
        w={372}
        h={70}
        tone="brand"
        title="protocol.py"
        mono
        lines={[c.sub.protocolPy]}
      />
      <Box
        x={608}
        y={386}
        w={372}
        h={70}
        tone="brand"
        title="types/protocol.ts"
        mono
        lines={[c.sub.protocolTs]}
      />
      <Arrow d="M395 421 H605" both width={3} />
      <Label x={500} y={409} size={13.5} tone="brand">
        {c.mirror}
      </Label>
      <Label x={500} y={443} size={12}>
        {c.mirrorSub}
      </Label>

      {/* Legend */}
      <rect
        x={120}
        y={489}
        width={14}
        height={14}
        rx={3}
        strokeWidth={1.5}
        className="fill-mint-soft stroke-mint"
      />
      <text x={142} y={501} fontSize={12.5} fontWeight={600} className="fill-ink-2">
        {c.legendPure}
      </text>
      <rect
        x={440}
        y={489}
        width={14}
        height={14}
        rx={3}
        strokeWidth={1.5}
        className="fill-brand-soft stroke-brand"
      />
      <text x={462} y={501} fontSize={12.5} fontWeight={600} className="fill-ink-2">
        {c.legendContract}
      </text>
      <rect
        x={680}
        y={489}
        width={14}
        height={14}
        rx={3}
        strokeWidth={1.5}
        strokeDasharray="4 3"
        className="fill-surface stroke-faint"
      />
      <text x={702} y={501} fontSize={12.5} fontWeight={600} className="fill-ink-2">
        {c.legendLazy}
      </text>
    </DiagramSvg>
  );
}

// --------------------------------------------------------------------------- 3. lifecycle

const STATES = [
  { key: 'WAITING', x: 20, tone: 'plain' },
  { key: 'ANSWERING', x: 290, tone: 'brand' },
  { key: 'MATCHED', x: 560, tone: 'mint' },
  { key: 'ENDED', x: 830, tone: 'muted' },
] as const;

function LifecycleDiagram() {
  const c = devGuideCopy.diagrams.lifecycle;
  return (
    <DiagramSvg
      width={WIDE_SIZE.lifecycle.w}
      height={WIDE_SIZE.lifecycle.h}
      title={c.title}
      desc={c.desc}
    >
      {STATES.map((st) => (
        <Box
          key={st.key}
          x={st.x}
          y={70}
          w={170}
          h={80}
          tone={st.tone}
          center
          title={st.key}
          mono
          lines={[c.status[st.key]]}
          lineSize={13.5}
        />
      ))}
      <Arrow d="M192 110 H288" />
      <Label x={240} y={100} size={12}>
        {c.start}
      </Label>
      <Arrow d="M462 110 H558" tone="mint" />
      <Label x={510} y={100} size={12}>
        {c.match}
      </Label>
      <Arrow d="M732 110 H828" tone="muted" />
      <Label x={780} y={100} size={12}>
        {c.end}
      </Label>
      {/* MATCHED → ANSWERING (next question), above */}
      <Arrow d="M635 68 C635 16, 385 16, 385 68" />
      <Label x={510} y={32} size={12} tone="brand">
        {c.next}
      </Label>
      {/* MATCHED ↺ (rematch), below */}
      <Arrow d="M612 152 C612 202, 678 202, 678 152" tone="mint" />
      <Label x={645} y={216} size={12} tone="mint">
        {c.rematch}
      </Label>
      {/* ENDED → WAITING (reset), along the bottom */}
      <Arrow d="M915 152 V240 H105 V152" tone="muted" dashed />
      <Label x={300} y={244} size={12}>
        {c.reset}
      </Label>
      <Label x={915} y={262} anchor="end" size={11.5} weight={600}>
        {c.anyState}
      </Label>

      {/* Inside MATCHED */}
      <rect
        x={20}
        y={272}
        width={960}
        height={330}
        rx={18}
        strokeWidth={1.5}
        strokeDasharray="7 6"
        fill="none"
        className="stroke-mint"
      />
      <Label x={44} y={277} anchor="start" size={13} tone="mint">
        {c.inside}
      </Label>

      {/* Unanimous check-off */}
      <rect
        x={44}
        y={300}
        width={344}
        height={282}
        rx={14}
        strokeWidth={1.5}
        className="fill-surface-2 stroke-line"
      />
      <text x={64} y={334} fontSize={15} fontWeight={800} className="fill-ink">
        {c.unanimous}
      </text>
      {[110, 170, 230].map((cx) => (
        <g key={cx}>
          <circle
            cx={cx}
            cy={398}
            r={24}
            strokeWidth={1.5}
            className="fill-mint-soft stroke-mint"
          />
          <Check cx={cx} cy={398} />
        </g>
      ))}
      <Arrow d="M262 398 H300" tone="mint" />
      <rect
        x={304}
        y={380}
        width={66}
        height={36}
        rx={18}
        strokeWidth={1.5}
        className="fill-mint-soft stroke-mint"
      />
      <text
        x={337}
        y={403}
        textAnchor="middle"
        fontSize={13.5}
        fontWeight={800}
        className="fill-mint-ink font-mono"
      >
        done
      </text>
      <text x={64} y={466} fontSize={13} fontWeight={500} className="fill-ink-2">
        {c.unanimousLines[0]}
      </text>
      <text x={64} y={486} fontSize={13} fontWeight={500} className="fill-ink-2">
        {c.unanimousLines[1]}
      </text>
      <text x={64} y={530} fontSize={12.5} fontWeight={700} className="fill-muted">
        {c.unanimousLines[2]}
      </text>

      {/* Helper Squad relay */}
      <rect
        x={410}
        y={300}
        width={546}
        height={282}
        rx={14}
        strokeWidth={1.5}
        className="fill-surface-2 stroke-line"
      />
      <text x={430} y={334} fontSize={15} fontWeight={800} className="fill-ink">
        {c.squad}
      </text>
      <Box
        x={430}
        y={360}
        w={140}
        h={64}
        title={c.queue}
        titleSize={13.5}
        lines={[c.queueSub]}
        lineSize={12}
      />
      <Box
        x={610}
        y={360}
        w={130}
        h={64}
        tone="brand"
        title="offered"
        mono
        titleSize={14.5}
        lines={[c.offered]}
        lineSize={12}
      />
      <Box
        x={800}
        y={360}
        w={136}
        h={64}
        tone="mint"
        title="helping"
        mono
        titleSize={14.5}
        lines={[c.helping]}
        lineSize={12}
      />
      <Box
        x={610}
        y={490}
        w={130}
        h={64}
        title="standby"
        mono
        titleSize={14.5}
        lines={[c.standby]}
        lineSize={12}
      />
      <Arrow d="M572 392 H608" />
      <Arrow d="M742 392 H798" tone="mint" />
      <Label x={770} y={383} size={12} tone="mint">
        {c.accept}
      </Label>
      <Arrow d="M650 488 V426" />
      <Label x={642} y={462} anchor="end" size={12} tone="brand">
        {c.pick}
      </Label>
      <Arrow d="M700 426 V488" tone="muted" dashed />
      <Label x={710} y={452} anchor="start" size={11.5}>
        {c.decline[0]}
      </Label>
      <Label x={710} y={468} anchor="start" size={11.5}>
        {c.decline[1]}
      </Label>
      <Arrow d="M868 426 V522 H742" tone="mint" />
      <Label x={808} y={541} size={12} tone="mint">
        {c.finish}
      </Label>
      <Label x={683} y={572} size={12} tone="mint">
        {c.guarantee}
      </Label>
    </DiagramSvg>
  );
}

// ---------------------------------------------------------------------------- 4. security

/** A pipeline stage: a chevron (the first one has a flat back). */
function chevron(x: number, y: number, w: number, h: number, first: boolean): string {
  const n = 14;
  const back = first ? `L${x} ${y + h}` : `L${x} ${y + h} L${x + n} ${y + h / 2}`;
  return `M${x} ${y} L${x + w - n} ${y} L${x + w} ${y + h / 2} L${x + w - n} ${y + h} ${back} Z`;
}

function SecurityDiagram() {
  const c = devGuideCopy.diagrams.security;
  const stageY = 56;
  const stageH = 124;
  const milestoneX = [250, 480, 710, 920];
  return (
    <DiagramSvg
      width={WIDE_SIZE.security.w}
      height={WIDE_SIZE.security.h}
      title={c.title}
      desc={c.desc}
    >
      {/* 1. Request path */}
      <LaneTitle y={20}>{c.laneRequest}</LaneTitle>
      {c.stages.map((stage, i) => {
        const x = 180 + i * 134;
        const last = i === c.stages.length - 1;
        return (
          <g key={stage.title}>
            <path
              d={chevron(x, stageY, 130, stageH, i === 0)}
              strokeWidth={1.5}
              strokeLinejoin="round"
              className={last ? 'fill-mint-soft stroke-mint' : 'fill-brand-soft stroke-brand'}
            />
            <circle
              cx={x + 34}
              cy={stageY + 28}
              r={11}
              className={last ? 'fill-mint-ink' : 'fill-brand'}
            />
            <text
              x={x + 34}
              y={stageY + 32.5}
              textAnchor="middle"
              fontSize={12.5}
              fontWeight={800}
              className="tnum fill-canvas"
            >
              {i + 1}
            </text>
            <text
              x={x + 22}
              y={stageY + 66}
              fontSize={13.5}
              fontWeight={800}
              className={last ? 'fill-mint-ink' : 'fill-brand-ink'}
            >
              {stage.title}
            </text>
            {stage.lines.map((line, j) => (
              <text
                key={line}
                x={x + 22}
                y={stageY + 87 + j * 17}
                fontSize={11.5}
                fontWeight={600}
                className="fill-ink-2"
              >
                {line}
              </text>
            ))}
          </g>
        );
      })}

      <line x1={20} y1={204} x2={980} y2={204} strokeWidth={1} className="stroke-line" />

      {/* 2. Data lifecycle */}
      <LaneTitle y={224}>{c.laneData}</LaneTitle>
      <Arrow d="M190 292 H962" tone="mint" width={3} />
      {c.milestones.map((m, i) => {
        const x = milestoneX[i] ?? 0;
        const end = i >= 2;
        return (
          <g key={m.title}>
            <circle
              cx={x}
              cy={292}
              r={10}
              strokeWidth={3}
              className={end ? 'fill-surface stroke-mint' : 'fill-surface stroke-brand'}
            />
            <text
              x={x}
              y={330}
              textAnchor="middle"
              fontSize={13.5}
              fontWeight={800}
              className="fill-ink"
            >
              {m.title}
            </text>
            <text
              x={x}
              y={350}
              textAnchor="middle"
              fontSize={12}
              fontWeight={600}
              className={end ? 'fill-mint-ink' : 'fill-muted'}
            >
              {m.sub}
            </text>
          </g>
        );
      })}

      <line x1={20} y1={384} x2={980} y2={384} strokeWidth={1} className="stroke-line" />

      {/* 3. Speed & stability */}
      <LaneTitle y={404}>{c.laneSpeed}</LaneTitle>
      {c.metrics.map((m, i) => {
        const x = 180 + i * 202;
        return (
          <g key={m.label}>
            <rect
              x={x}
              y={440}
              width={190}
              height={130}
              rx={14}
              strokeWidth={1.5}
              className="fill-surface stroke-line-strong"
            />
            <text x={x + 20} y={500} fontSize={30} fontWeight={800} className="tnum fill-brand-ink">
              {m.value}
            </text>
            <text x={x + 20} y={532} fontSize={12.5} fontWeight={600} className="fill-muted">
              {m.label}
            </text>
          </g>
        );
      })}
    </DiagramSvg>
  );
}
