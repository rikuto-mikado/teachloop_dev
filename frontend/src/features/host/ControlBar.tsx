import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import type { ConfirmOptions } from '@/components/ui/feedback-context';
import { cn } from '@/lib/cn';
import type { HostAction, TeacherView } from '@/types/protocol';
import { hostCopy } from './copy';
import type { BusyKey } from './HostConsole';
import { cleanTitleInput } from './logic';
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
}: {
  view: TeacherView;
  busy: BusyKey;
  offline: boolean;
  act: Act;
}) {
  const c = hostCopy.control;
  const inputId = useId();
  const hintId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);

  // The title draft survives live updates and is cleared only when status/round changes.
  const phaseKey = `${view.status}:${view.round}`;
  const [draft, setDraft] = useState('');
  const [titleError, setTitleError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [draftKey, setDraftKey] = useState(phaseKey);
  if (draftKey !== phaseKey) {
    setDraftKey(phaseKey);
    setDraft('');
    setTitleError(null);
    setShakeKey(0);
  }

  const needsTitle = view.status === 'WAITING' || view.status === 'MATCHED';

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
    if (titleError) setTitleError(null);
  };

  /** Blocked attempt: explain, shake and focus instead of failing silently. */
  const requireTitle = (): boolean => {
    if (!needsTitle || title) return true;
    setTitleError(c.titleRequired);
    setShakeKey((k) => k + 1);
    inputRef.current?.focus();
    return false;
  };

  let cta: {
    label: string;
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
        variant: 'primary',
        key: 'host.start',
        run: () =>
          void act(
            { type: 'host.start', title },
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
      hint = c.hintMatched;
      cta = {
        label: c.next,
        variant: 'ok',
        key: 'host.next_round',
        run: () => void act({ type: 'host.next_round', title }),
      };
      break;
    case 'ENDED':
      hint = c.hintEnded;
      cta = {
        label: c.reset,
        variant: 'dark',
        key: 'host.reset',
        run: () => void act({ type: 'host.reset' }),
      };
      break;
  }

  const blocked = needsTitle && !title;

  return (
    <Card className="p-5 sm:p-6">
      <h1 className="text-2xl font-extrabold tracking-tight text-balance break-all sm:text-3xl">
        {hostCopy.headerTitle(view.status, view.title)}
      </h1>

      <form
        noValidate
        className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-start"
        onSubmit={(e) => {
          e.preventDefault();
          if (disabled || cta.disabled) return;
          if (requireTitle()) cta.run();
        }}
      >
        {needsTitle ? (
          <QuestionTitleField
            id={inputId}
            inputRef={inputRef}
            label={view.status === 'WAITING' ? c.titleLabelFirst : c.titleLabelNext(view.round)}
            value={draft}
            cleaned={title}
            onChange={changeDraft}
            questionNumber={view.status === 'WAITING' ? 1 : view.round + 1}
            error={titleError}
            shakeKey={shakeKey}
          />
        ) : null}
        <div className={cn('flex flex-col gap-3 sm:flex-row', needsTitle && 'lg:mt-[1.625rem]')}>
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
              'lg:min-w-80',
              !needsTitle && 'lg:min-w-96',
              blocked && 'opacity-55 saturate-50 hover:opacity-70 active:scale-100',
            )}
            aria-describedby={hintId}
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
                void act({ type: 'host.match' }, { confirm: hostCopy.confirm.rematch })
              }
            >
              {c.rematch}
            </Button>
          ) : null}
        </div>
      </form>

      <p id={hintId} className="mt-1 text-sm text-muted" aria-live="polite">
        {hint}
      </p>

      {/* In ENDED the primary CTA already is "reset" and "end" does not apply. */}
      {view.status !== 'ENDED' ? (
        <div className="mt-5 flex flex-wrap gap-2 border-t border-line pt-4">
          <Button
            size="sm"
            variant="danger-soft"
            loading={busy === 'host.end'}
            disabled={disabled}
            onClick={() =>
              void act(
                { type: 'host.end' },
                { confirm: { ...hostCopy.confirm.end, tone: 'danger' } },
              )
            }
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
          >
            {c.reset}
          </Button>
        </div>
      ) : null}
    </Card>
  );
}
