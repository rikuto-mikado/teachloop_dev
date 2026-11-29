import { AnimatePresence, m } from 'motion/react';
import { useId, useState, type ReactNode } from 'react';
import { Glyph } from '@/components/icons/Glyph';
import type { GlyphName } from '@/components/icons/glyphs';
import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Segmented } from '@/components/ui/Segmented';
import { SwitchButton } from '@/components/ui/Switch';
import { formatDuration } from '@/lib/countdown';
import { cn } from '@/lib/cn';
import type { TeacherView } from '@/types/protocol';
import { hostCopy } from './copy';
import type { BusyKey } from './HostConsole';
import { upcoming } from './plan';
import { DurationPicker } from './TimerControl';

type Tone = 'brand' | 'help' | 'ok' | 'unsure' | 'neutral';

const TONES: Record<Tone, string> = {
  brand: 'bg-brand-soft text-brand-ink',
  help: 'bg-help-soft text-help-ink',
  ok: 'bg-ok-soft text-ok-ink',
  unsure: 'bg-unsure-soft text-unsure-ink',
  neutral: 'bg-surface-3 text-ink-2',
};

/**
 * 授業の設定 (lobby): one compact row per setting — name, its current state in one line,
 * and the control. The longer explanation is one tap away (ⓘ), so the card stays short
 * on a phone and beside the waiting room on a laptop.
 */
export function LessonSettings({
  view,
  busy,
  offline,
  onToggleChat,
  onTimerSettings,
  onOpenPlan,
  onGroupSize,
  onToggleSound,
  planLocked = false,
}: {
  /** Demo: the plan is fixed. */
  planLocked?: boolean;
  view: TeacherView;
  busy: BusyKey;
  offline: boolean;
  onToggleChat: (enabled: boolean) => void;
  onTimerSettings: (autoStart: boolean, seconds: number) => void;
  onOpenPlan: () => void;
  onGroupSize: (size: number | null) => void;
  onToggleSound: (enabled: boolean) => void;
}) {
  const s = hostCopy.settings;
  const { autoStart, seconds } = view.timerSettings;
  const queue = upcoming(view.plan);
  const next = queue[0];

  return (
    <Card className="min-w-0 p-4 sm:p-5">
      <SectionTitle className="px-1 text-base">{s.title}</SectionTitle>
      <div className="mt-2 divide-y divide-line">
        <SettingRow
          icon="chat"
          tone="brand"
          title={hostCopy.chat.label}
          status={view.chatEnabled ? s.chatOn : s.chatOff}
          info={hostCopy.chat.description}
          control={(labelId) => (
            <SwitchButton
              checked={view.chatEnabled}
              onChange={onToggleChat}
              labelledBy={labelId}
              loading={busy === 'host.set_chat'}
              disabled={offline}
            />
          )}
        />

        <SettingRow
          icon="stopwatch"
          tone="help"
          title={hostCopy.timer.label}
          status={autoStart ? s.timerOn(formatDuration(seconds)) : s.timerOff}
          info={hostCopy.timer.description}
          control={(labelId) => (
            <SwitchButton
              checked={autoStart}
              onChange={(on) => onTimerSettings(on, seconds)}
              labelledBy={labelId}
              loading={busy === 'host.set_timer'}
              disabled={offline}
            />
          )}
        >
          {autoStart ? (
            <DurationPicker
              value={seconds}
              disabled={offline || busy === 'host.set_timer'}
              onChange={(next) => onTimerSettings(autoStart, next)}
            />
          ) : null}
        </SettingRow>

        <SettingRow
          icon="people"
          tone="unsure"
          title={hostCopy.groupSize.label}
          status={view.groupSize === null ? s.sizeAuto : s.sizeFixed(view.groupSize)}
          info={hostCopy.groupSize.description}
        >
          <Segmented
            label={hostCopy.groupSize.label}
            options={hostCopy.groupSize.options}
            value={view.groupSize}
            onChange={onGroupSize}
            disabled={offline || busy === 'host.set_group_size'}
          />
        </SettingRow>

        <SettingRow
          icon={view.soundEnabled ? 'soundOn' : 'soundOff'}
          tone="neutral"
          title={hostCopy.sound.label}
          status={view.soundEnabled ? s.soundOn : s.soundOff}
          info={hostCopy.sound.description}
          control={(labelId) => (
            <SwitchButton
              checked={view.soundEnabled}
              onChange={onToggleSound}
              labelledBy={labelId}
              loading={busy === 'host.set_sound'}
              disabled={offline}
            />
          )}
        />

        <SettingRow
          icon="list"
          tone="ok"
          title={hostCopy.plan.open}
          badge={hostCopy.plan.countBadge(queue.length, view.plan.length)}
          status={view.plan.length === 0 ? s.planEmpty : next ? s.planNext(next.title) : s.planDone}
          info={hostCopy.plan.description}
          control={() =>
            planLocked ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2.5 py-1 text-xs font-bold text-muted">
                <Glyph name="lock" className="size-3.5" />
                {hostCopy.demo.planLocked}
              </span>
            ) : (
              <Button size="sm" variant="secondary" disabled={offline} onClick={onOpenPlan}>
                {view.plan.length > 0 ? hostCopy.plan.edit : hostCopy.plan.fill}
              </Button>
            )
          }
        />
      </div>
    </Card>
  );
}

function SettingRow({
  icon,
  tone,
  title,
  status,
  badge,
  info,
  control,
  children,
}: {
  icon: GlyphName;
  tone: Tone;
  title: string;
  status: string;
  badge?: string;
  info: string;
  /** The control, given the id of the visible title (for aria-labelledby). */
  control?: (labelId: string) => ReactNode;
  /** Extra control under the row (e.g. a picker). */
  children?: ReactNode;
}) {
  const labelId = useId();
  const infoId = useId();
  const [open, setOpen] = useState(false);
  return (
    <div className="px-1 py-3">
      <div className="flex items-center gap-3">
        <span
          className={cn('grid size-9 shrink-0 place-items-center rounded-full', TONES[tone])}
          aria-hidden="true"
        >
          <Glyph name={icon} className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span id={labelId} className="text-[15px] leading-snug font-extrabold text-ink">
              {title}
            </span>
            {badge ? (
              <span className="tnum shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-bold text-muted">
                {badge}
              </span>
            ) : null}
            <button
              type="button"
              onClick={() => setOpen((o) => !o)}
              aria-expanded={open}
              aria-controls={infoId}
              aria-label={`${title}：${hostCopy.settings.more}`}
              className={cn(
                'grid size-6 shrink-0 place-items-center rounded-full transition-colors',
                open ? 'text-brand' : 'text-faint hover:text-ink-2',
              )}
            >
              <Glyph name="info" className="size-4" />
            </button>
          </div>
          <p
            className="line-clamp-2 text-[13px] leading-snug font-bold text-muted"
            aria-live="polite"
          >
            {status}
          </p>
        </div>
        {control ? <div className="shrink-0">{control(labelId)}</div> : null}
      </div>
      <AnimatePresence initial={false}>
        {open ? (
          <m.p
            id={infoId}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.18 }}
            className="overflow-hidden text-[13px] leading-relaxed text-muted sm:pl-12"
          >
            <span className="mt-2 block rounded-md bg-surface-2 px-3 py-2">{info}</span>
          </m.p>
        ) : null}
      </AnimatePresence>
      {children ? <div className="mt-2.5 sm:pl-12">{children}</div> : null}
    </div>
  );
}
