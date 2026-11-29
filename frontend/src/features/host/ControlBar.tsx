import { useEffect, useId, useRef, useState } from 'react';
import { Glyph } from '@/components/icons/Glyph';
import type { GlyphName } from '@/components/icons/glyphs';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { ConfirmOptions } from '@/components/ui/feedback-context';
import { cn } from '@/lib/cn';
import type { HostAction, TeacherView } from '@/types/protocol';
import { hostCopy } from './copy';
import type { BusyKey } from './HostConsole';
import { cleanTitleInput } from './logic';
import { upcoming } from './plan';
import { QuestionTitleField } from './QuestionTitleField';

type Act = (
  action: HostAction,
  options?: { confirm?: ConfirmOptions; key?: BusyKey },
) => Promise<boolean>;

/** Primary CTA per status, title input, hint and secondary actions (prototype control panel). */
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
  const inputRef = useRef<HTMLInputElement | null>(null);

  const needsTitle = view.status === 'WAITING' || view.status === 'MATCHED';
  const queue = upcoming(view.plan);
  const next = queue[0] ?? null;

  // The title draft survives live updates and is reset only when status/round changes.
  // With a question plan, the next planned question is filled in (and linked, so the
  // server marks it as asked). A plan edit refreshes the suggestion only while the field
  // still holds untouched auto-filled text — never over what the teacher typed.
  const phaseKey = `${view.status}:${view.round}`;
  const suggestionKey = next ? `${next.id}:${next.title}` : '';
  const [draft, setDraft] = useState('');
  const [linkedId, setLinkedId] = useState<string | null>(null);
  const [autoText, setAutoText] = useState<string | null>(null);
  const [titleError, setTitleError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [draftKey, setDraftKey] = useState<string | null>(null);
  const [seenSuggestion, setSeenSuggestion] = useState(suggestionKey);

  const fillFromPlan = () => {
    const text = needsTitle && next ? next.title : '';
    setDraft(text);
    setLinkedId(text && next ? next.id : null);
    setAutoText(text || null);
  };
  if (draftKey !== phaseKey) {
    setDraftKey(phaseKey);
    setSeenSuggestion(suggestionKey);
    setTitleError(null);
    setShakeKey(0);
    fillFromPlan();
  } else if (seenSuggestion !== suggestionKey) {
    setSeenSuggestion(suggestionKey);
    if (draft === '' || draft === autoText) fillFromPlan();
  }

  // When a title becomes due (lobby, or right after matching), put the caret there so the
  // teacher can type the next question while students are busy. Only with a mouse/trackpad:
  // on touch devices this would pop the keyboard over the console.
  useEffect(() => {
    if (!needsTitle) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;
    inputRef.current?.focus({ preventScroll: true });
  }, [phaseKey, needsTitle]);

  const disabled = busy !== null || offline;
  const title = cleanTitleInput(draft);
  const unanswered = view.unansweredNames.length;

  const changeDraft = (value: string) => {
    setDraft(value);
    setAutoText(null);
    if (!cleanTitleInput(value)) setLinkedId(null);
    if (titleError) setTitleError(null);
  };

  const pickPlanItem = (id: string) => {
    const item = view.plan.find((p) => p.id === id);
    if (!item) return;
    setDraft(item.title);
    setLinkedId(item.id);
    setAutoText(item.title);
    if (titleError) setTitleError(null);
  };

  // Only a still-upcoming item is sent; anything else is just a typed title.
  const typedPlanItemId =
    linkedId !== null && queue.some((p) => p.id === linkedId) ? linkedId : undefined;
  // Locked (demo): always the next planned question, exactly as written.
  const sendTitle = locked ? (next?.title ?? '') : title;
  const planItemId = locked ? next?.id : typedPlanItemId;
  const lockedOut = locked && needsTitle && !next; // demo questions used up

  /** Blocked attempt: explain, shake and focus instead of failing silently. */
  const requireTitle = (): boolean => {
    if (!needsTitle || sendTitle || lockedOut) return true;
    setTitleError(c.titleRequired);
    setShakeKey((k) => k + 1);
    inputRef.current?.focus();
    return false;
  };

  let cta: {
    label: string;
    glyph: GlyphName;
    variant: 'primary' | 'ok' | 'dark';
    key: HostAction['type'];
    disabled?: boolean;
    run: () => void;
  };
  let hint: string;

  switch (view.status) {
    case 'WAITING':
      hint = c.hintWaiting(view.totalJoined);
      cta = {
        label: c.start,
        glyph: 'rocket',
        variant: 'primary',
        key: 'host.start',
        run: () =>
          void act(
            { type: 'host.start', title: sendTitle, planItemId },
            view.totalJoined === 0 ? { confirm: hostCopy.confirm.startEmpty } : undefined,
          ),
      };
      break;
    case 'ANSWERING':
      hint =
        view.totalAnswered === 0
          ? c.hintAnsweringEmpty
          : c.hintAnswering(view.totalAnswered, view.totalJoined);
      cta = {
        label: c.match,
        glyph: 'pair',
        variant: 'primary',
        key: 'host.match',
        disabled: view.totalAnswered === 0,
        run: () =>
          void act(
            { type: 'host.match' },
            unanswered > 0 ? { confirm: hostCopy.confirm.matchUnanswered(unanswered) } : undefined,
          ),
      };
      break;
    case 'MATCHED':
      if (lockedOut) {
        hint = hostCopy.demo.lastHint;
        cta = {
          label: hostCopy.demo.finish,
          glyph: 'flag',
          variant: 'dark',
          key: 'host.end',
          run: () => void act({ type: 'host.end' }),
        };
        break;
      }
      hint = c.hintMatched;
      cta = {
        label: c.next,
        glyph: 'next',
        variant: 'ok',
        key: 'host.next_round',
        run: () => void act({ type: 'host.next_round', title: sendTitle, planItemId }),
      };
      break;
    case 'ENDED':
      hint = c.hintEnded;
      cta = {
        label: c.reset,
        glyph: 'reset',
        variant: 'dark',
        key: 'host.reset',
        run: () => void act({ type: 'host.reset' }),
      };
      break;
  }

  const blocked = needsTitle && !lockedOut && !sendTitle;

  // 終了 / リセット: rarely used, so they never push the primary CTA down. Wide: right of the
  // title. Narrow (phones, the lobby column): a quiet row under the CTA.
  const secondary = (where: 'top' | 'bottom') =>
    view.status !== 'ENDED' ? (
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
    ) : null;

  return (
    // A container: the bar is full width in class, but shares the row with 授業の設定 in the
    // lobby, so its layout follows its own width rather than the window's.
    <Card variant="glass" className="@container p-4 sm:px-6 sm:py-5">
      {/* Title + what to do next, with the rarely used actions on the right: one compact
          band, so the class (groups, stats) gets the screen. */}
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
        {secondary('top')}
      </div>

      <form
        noValidate
        className="mt-3 flex flex-col gap-3 @3xl:flex-row @3xl:items-start"
        onSubmit={(e) => {
          e.preventDefault();
          if (disabled || cta.disabled) return;
          if (requireTitle()) cta.run();
        }}
      >
        {needsTitle && locked ? (
          next ? (
            <LockedTitle
              label={view.status === 'WAITING' ? c.titleLabelFirst : c.titleLabelNext(view.round)}
              title={next.title}
            />
          ) : null
        ) : needsTitle ? (
          <QuestionTitleField
            id={inputId}
            inputRef={inputRef}
            label={view.status === 'WAITING' ? c.titleLabelFirst : c.titleLabelNext(view.round)}
            value={draft}
            cleaned={title}
            onChange={changeDraft}
            onQuickFill={(text) => {
              changeDraft(text);
              setLinkedId(null);
            }}
            questionNumber={view.status === 'WAITING' ? 1 : view.round + 1}
            error={titleError}
            shakeKey={shakeKey}
            suggestions={queue.filter((p) => p.id !== typedPlanItemId).slice(0, 3)}
            onPickSuggestion={pickPlanItem}
            linked={typedPlanItemId !== undefined}
            planLeft={queue.length}
            planTotal={view.plan.length}
            onOpenPlan={onOpenPlan}
          />
        ) : null}
        <div className={cn('flex flex-col gap-3 @lg:flex-row', needsTitle && '@3xl:mt-[1.625rem]')}>
          <Button
            type="submit"
            size="xl"
            variant={cta.variant}
            loading={busy === cta.key}
            disabled={disabled || cta.disabled}
            // Not `disabled`: a click must still explain what is missing.
            aria-disabled={blocked || undefined}
            title={blocked ? c.ctaBlocked : undefined}
            className={cn(
              '@3xl:min-w-80',
              !needsTitle && '@3xl:min-w-96',
              blocked && 'opacity-55 saturate-50 hover:opacity-70 active:scale-100',
            )}
            aria-describedby={hintId}
            icon={<Glyph name={cta.glyph} className="size-6" />}
          >
            {cta.label}
          </Button>
          {view.status === 'MATCHED' ? (
            <Button
              size="xl"
              variant="secondary"
              loading={busy === 'host.match'}
              disabled={disabled}
              onClick={() =>
                void act(
                  { type: 'host.match' },
                  {
                    confirm: view.recheckEnabled
                      ? hostCopy.confirm.rematchWithRecheck
                      : hostCopy.confirm.rematch,
                  },
                )
              }
              icon={<Glyph name="shuffle" className="size-6" />}
            >
              {c.rematch}
            </Button>
          ) : null}
        </div>
      </form>
      {secondary('bottom')}
    </Card>
  );
}

/** Demo: the next question, fixed (read-only), in the place of the title field. */
function LockedTitle({ label, title }: { label: string; title: string }) {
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
