import { useId, type ReactNode } from 'react';
import { Glyph } from '@/components/icons/Glyph';
import type { GlyphName } from '@/components/icons/glyphs';
import { Button } from '@/components/ui/Button';
import { Card, SectionTitle } from '@/components/ui/Card';
import { CompactSelect } from '@/components/ui/CompactSelect';
import { InfoTip } from '@/components/ui/InfoTip';
import { SwitchButton } from '@/components/ui/Switch';
import { formatDuration } from '@/lib/countdown';
import { cn } from '@/lib/cn';
import type { TeacherView } from '@/types/protocol';
import { hostCopy } from './copy';
import type { BusyKey } from './HostConsole';
import { upcoming } from './plan';
import { commonCopy } from '@/lib/commonCopy';

type Tone = 'brand' | 'help' | 'ok' | 'unsure' | 'neutral';

const TONES: Record<Tone, string> = {
  brand: 'bg-brand-soft text-brand-ink',
  help: 'bg-help-soft text-help-ink',
  ok: 'bg-ok-soft text-ok-ink',
  unsure: 'bg-unsure-soft text-unsure-ink',
  neutral: 'bg-surface-3 text-ink-2',
};

/**
 * 授業の設定 (lobby): one row per setting, all the same height — name, its state in one
 * short line, and a single control. Explanations open in a floating bubble (ⓘ), so the
 * card never grows and the whole lobby fits on one screen.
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
  onToggleRecheck,
  onToggleAvoidRepeat,
  onToggleHelpCall,
  onToggleSquad,
  planLocked = false,
  className,
}: {
  onToggleHelpCall: (enabled: boolean) => void;
  onToggleSquad: (enabled: boolean) => void;
  onToggleRecheck: (enabled: boolean) => void;
  onToggleAvoidRepeat: (enabled: boolean) => void;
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
  className?: string;
}) {
  const s = hostCopy.settings;
  const { autoStart, seconds } = view.timerSettings;
  const queue = upcoming(view.plan);
  const next = queue[0];
  const timerBusy = busy === 'host.set_timer';

  return (
    <Card
      variant="glass"
      className={cn('flex min-w-0 flex-col px-4 pt-4 pb-2 sm:px-5 sm:pt-4.5', className)}
    >
      <SectionTitle className="px-1 text-base">{s.title}</SectionTitle>
      <div className="mt-1 divide-y divide-line">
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
          status={
            autoStart ? (
              <span className="inline-flex items-center gap-1.5">
                {s.timerOnShort}
                <CompactSelect
                  label={hostCopy.timer.duration}
                  value={String(seconds)}
                  disabled={offline || timerBusy}
                  onChange={(v) => onTimerSettings(true, Number(v))}
                  options={hostCopy.timer.presets.map((p) => ({
                    value: String(p),
                    label: formatDuration(p),
                  }))}
                  columns={3}
                />
              </span>
            ) : (
              s.timerOff
            )
          }
          info={hostCopy.timer.description}
          control={(labelId) => (
            <SwitchButton
              checked={autoStart}
              onChange={(on) => onTimerSettings(on, seconds)}
              labelledBy={labelId}
              loading={timerBusy}
              disabled={offline}
            />
          )}
        />

        <SettingRow
          icon="recheck"
          tone="brand"
          title={hostCopy.recheck.label}
          status={view.recheckEnabled ? s.recheckOn : s.recheckOff}
          info={hostCopy.recheck.description}
          control={(labelId) => (
            <SwitchButton
              checked={view.recheckEnabled}
              onChange={onToggleRecheck}
              labelledBy={labelId}
              loading={busy === 'host.set_recheck'}
              disabled={offline}
            />
          )}
        />

        <SettingRow
          icon="bell"
          tone="help"
          title={hostCopy.helpCall.label}
          status={view.helpCallEnabled ? s.helpCallOn : s.helpCallOff}
          info={hostCopy.helpCall.description}
          control={(labelId) => (
            <SwitchButton
              checked={view.helpCallEnabled}
              onChange={onToggleHelpCall}
              labelledBy={labelId}
              loading={busy === 'host.set_help_call'}
              disabled={offline}
            />
          )}
        />

        <SettingRow
          icon="helper"
          tone="unsure"
          title={hostCopy.squad.label}
          status={view.helperSquadEnabled ? s.squadOn : s.squadOff}
          info={hostCopy.squad.description}
          control={(labelId) => (
            <SwitchButton
              checked={view.helperSquadEnabled}
              onChange={onToggleSquad}
              labelledBy={labelId}
              loading={busy === 'host.set_helper_squad'}
              disabled={offline}
            />
          )}
        />

        <SettingRow
          icon="people"
          tone="unsure"
          title={hostCopy.groupSize.label}
          status={view.groupSize === null ? s.sizeAuto : s.sizeFixed(view.groupSize)}
          info={hostCopy.groupSize.description}
          control={() => (
            <CompactSelect
              label={hostCopy.groupSize.label}
              value={view.groupSize === null ? '' : String(view.groupSize)}
              disabled={offline || busy === 'host.set_group_size'}
              onChange={(v) => onGroupSize(v === '' ? null : Number(v))}
              options={hostCopy.groupSize.options.map((o) => ({
                value: o.value === null ? '' : String(o.value),
                label: o.label,
                hint: o.title,
              }))}
              columns={4}
              lead
              large
            />
          )}
        />

        <SettingRow
          icon="freshPair"
          tone="unsure"
          title={hostCopy.avoidRepeat.label}
          status={view.avoidRepeat ? s.avoidRepeatOn : s.avoidRepeatOff}
          info={hostCopy.avoidRepeat.description}
          control={(labelId) => (
            <SwitchButton
              checked={view.avoidRepeat}
              onChange={onToggleAvoidRepeat}
              labelledBy={labelId}
              loading={busy === 'host.set_avoid_repeat'}
              disabled={offline}
            />
          )}
        />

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
}: {
  icon: GlyphName;
  tone: Tone;
  title: string;
  status: ReactNode;
  badge?: string;
  info: string;
  /** The control, given the id of the visible title (for aria-labelledby). */
  control: (labelId: string) => ReactNode;
}) {
  const labelId = useId();
  return (
    <div className="flex min-h-14 items-center gap-3 px-1 py-1.5">
      <span
        className={cn('grid size-8 shrink-0 place-items-center rounded-full', TONES[tone])}
        aria-hidden="true"
      >
        <Glyph name={icon} className="size-[1.125rem]" />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex min-w-0 items-center gap-1">
          <span id={labelId} className="truncate text-[15px] leading-snug font-extrabold text-ink">
            {title}
          </span>
          {badge ? (
            <span className="tnum shrink-0 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-bold text-muted">
              {badge}
            </span>
          ) : null}
          <InfoTip label={`${title}${commonCopy.colon}${hostCopy.settings.more}`}>{info}</InfoTip>
        </div>
        <div
          className="flex min-h-6 min-w-0 items-center text-[13px] leading-snug font-bold text-muted"
          aria-live="polite"
        >
          <span className="min-w-0 truncate">{status}</span>
        </div>
      </div>
      <div className="shrink-0">{control(labelId)}</div>
    </div>
  );
}
