import { useEffect, useId } from 'react';
import { Glyph } from '@/components/icons/Glyph';
import type { GlyphName } from '@/components/icons/glyphs';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { ConfirmOptions } from '@/components/ui/feedback-context';
import { cn } from '@/lib/cn';
import type { HostAction, TeacherView } from '@/types/protocol';
import { hostCopy } from './copy';
import type { BusyKey } from './HostConsole';
import { QuestionTitleField } from './QuestionTitleField';
import { useTitleDraft } from './useTitleDraft';

export type Act = (
  action: HostAction,
  options?: { confirm?: ConfirmOptions; key?: BusyKey },
) => Promise<boolean>;

/**
 * The lobby / summary control bar: title, the primary CTA (start, or reset after the
 * lesson) with its required title field, and the rarely used secondary actions. In class
 * (ANSWERING / MATCHED) the compact `ClassBar` takes its place.
 */
export function ControlBar({
  view,
  busy,
  offline,
  act,
  onOpenPlan,
  locked = false,
}: {
  view: TeacherView;
  busy: BusyKey;
  offline: boolean;
  act: Act;
  onOpenPlan: () => void;
  /** Demo: questions come only from the fixed plan; nothing can be typed or edited. */
  locked?: boolean;
}) {
  const c = hostCopy.control;
  const inputId = useId();
  const hintId = useId();
  const draft = useTitleDraft(view, locked);
  const { needsTitle, phaseKey, inputRef } = draft;

  // When a title becomes due, put the caret there. Only with a mouse/trackpad: on touch
  // devices this would pop the keyboard over the console.
  useEffect(() => {
    if (!needsTitle) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;
    inputRef.current?.focus({ preventScroll: true });
  }, [phaseKey, needsTitle, inputRef]);

  const disabled = busy !== null || offline;
  const waiting = view.status === 'WAITING';
  const cta: {
    label: string;
    glyph: GlyphName;
    variant: 'primary' | 'dark';
    key: HostAction['type'];
    run: () => void;
  } = waiting
    ? {
        label: c.start,
        glyph: 'rocket',
        variant: 'primary',
        key: 'host.start',
        run: () =>
          void act(
            { type: 'host.start', title: draft.sendTitle, planItemId: draft.planItemId },
            view.totalJoined === 0 ? { confirm: hostCopy.confirm.startEmpty } : undefined,
          ),
      }
    : {
        label: c.reset,
        glyph: 'reset',
        variant: 'dark',
        key: 'host.reset',
        run: () => void act({ type: 'host.reset' }),
      };
  const hint = waiting ? c.hintWaiting(view.totalJoined) : c.hintEnded;
  const blocked = draft.blocked;

  return (
    // A container: the bar shares the row with 授業の設定 in the lobby, so its layout
    // follows its own width rather than the window's.
    <Card variant="glass" className="@container p-4 sm:px-6 sm:py-5">
      <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
        <div className="min-w-0 flex-1 basis-64">
          <h1 className="text-xl font-extrabold tracking-tight text-balance wrap-anywhere sm:text-2xl sm:leading-tight">
            {hostCopy.headerTitle(view.status, view.title)}
          </h1>
          <p id={hintId} className="mt-0.5 text-sm text-muted" aria-live="polite">
            {hint}
          </p>
        </div>
        {/* In ENDED the primary CTA already is "reset" and "end" does not apply. */}
        {waiting ? (
          <SecondaryActions where="top" busy={busy} disabled={disabled} act={act} />
        ) : null}
      </div>

      <form
        noValidate
        className="mt-3 flex flex-col gap-3 @3xl:flex-row @3xl:items-start"
        onSubmit={(e) => {
          e.preventDefault();
          if (disabled) return;
          if (draft.requireTitle()) cta.run();
        }}
      >
        {needsTitle && locked ? (
          draft.next ? (
            <LockedTitle label={draft.label} title={draft.next.title} />
          ) : null
        ) : needsTitle ? (
          <QuestionTitleField
            id={inputId}
            label={draft.label}
            onOpenPlan={onOpenPlan}
            {...draft.fieldProps}
          />
        ) : null}
        <div className={cn('flex flex-col gap-3 @lg:flex-row', needsTitle && '@3xl:mt-[1.625rem]')}>
          <Button
            type="submit"
            size="xl"
            variant={cta.variant}
            loading={busy === cta.key}
            disabled={disabled}
            // Not `disabled`: a click must still explain what is missing.
            aria-disabled={blocked || undefined}
            title={blocked ? c.ctaBlocked : undefined}
            className={cn(
              // A 360 px phone is too narrow for 「授業スタート（第1問を開始）」 at xl padding:
              // tighter sides, and a second line rather than spilling past the button's edge.
              'max-sm:px-4 max-sm:leading-snug max-sm:whitespace-normal',
              '@3xl:min-w-80',
              !needsTitle && '@3xl:min-w-96',
              blocked && 'opacity-55 saturate-50 hover:opacity-70 active:scale-100',
            )}
            aria-describedby={hintId}
            icon={<Glyph name={cta.glyph} className="size-6" />}
          >
            {cta.label}
          </Button>
        </div>
      </form>
      {waiting ? (
        <SecondaryActions where="bottom" busy={busy} disabled={disabled} act={act} />
      ) : null}
    </Card>
  );
}

/**
 * 終了 / リセット: rarely used, so they never push the primary CTA down. Wide: right of the
 * title. Narrow (phones, the lobby column): a quiet row under the CTA.
 */
function SecondaryActions({
  where,
  busy,
  disabled,
  act,
}: {
  where: 'top' | 'bottom';
  busy: BusyKey;
  disabled: boolean;
  act: Act;
}) {
  const c = hostCopy.control;
  return (
    <div
      className={cn(
        'flex flex-wrap gap-1.5',
        where === 'top'
          ? 'hidden @lg:flex'
          : 'mt-3 justify-center border-t border-line/70 pt-3 @lg:hidden',
      )}
    >
      <Button
        size="sm"
        variant="danger-soft"
        loading={busy === 'host.end'}
        disabled={disabled}
        onClick={() =>
          void act({ type: 'host.end' }, { confirm: { ...hostCopy.confirm.end, tone: 'danger' } })
        }
        icon={<Glyph name="flag" className="size-4" />}
      >
        {c.end}
      </Button>
      <Button
        size="sm"
        variant="ghost"
        loading={busy === 'host.reset'}
        disabled={disabled}
        onClick={() =>
          void act(
            { type: 'host.reset' },
            { confirm: { ...hostCopy.confirm.reset, tone: 'danger' } },
          )
        }
        icon={<Glyph name="reset" className="size-4" />}
      >
        {c.reset}
      </Button>
    </div>
  );
}

/** Demo: the next question, fixed (read-only), in the place of the title field. */
export function LockedTitle({ label, title }: { label: string; title: string }) {
  return (
    <div className="flex min-w-0 flex-1 flex-col @3xl:max-w-xl">
      <span className="mb-1.5 flex items-center gap-2 px-0.5 text-sm font-extrabold text-ink-2">
        {label}
        <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] leading-none font-extrabold text-brand-ink">
          <Glyph name="lock" className="size-3" />
          {hostCopy.demo.fixed}
        </span>
      </span>
      <p
        className="flex h-16 items-center rounded-md bg-surface-2 px-4 text-lg font-bold text-ink ring-2 ring-line ring-inset"
        aria-readonly="true"
      >
        <span className="truncate">{title}</span>
      </p>
      <p className="mt-2 min-h-8 px-0.5 text-sm text-muted">{hostCopy.demo.fixedNote}</p>
    </div>
  );
}
