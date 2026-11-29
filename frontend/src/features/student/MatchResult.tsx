import { m } from 'motion/react';
import { GroupMarkBadge } from '@/components/group/GroupMarkBadge';
import { Glyph, MoodFace } from '@/components/icons/Glyph';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { groupMark } from '@/lib/groupMark';
import type { Choice, MatchInfo, TimerView } from '@/types/protocol';
import { studentCopy } from './copy';
import { GroupChat } from './GroupChat';
import { HelpCall } from './HelpCall';
import { Recheck } from './Recheck';
import { matchHeadline, matchTheme, partnerRoleLabel, type MatchTheme } from './logic';
import { TeachTimer } from './TeachTimer';
import { commonCopy } from '@/lib/commonCopy';

const BOX: Record<MatchTheme, string> = {
  teach: 'bg-ok-soft text-ok-ink ring-ok/40',
  learn: 'bg-help-soft text-help-ink ring-help/40',
  share: 'bg-unsure-soft text-unsure-ink ring-unsure/40',
};

export function MatchResult({
  title,
  info,
  sending,
  disabled,
  onDone,
  onChatSend,
  timer,
  clockOffset,
  onFind,
  recheck,
  callSending,
  onCall,
}: {
  title: string;
  info: MatchInfo;
  /** もう一回チェック (null = off for this room). Shown once the group is done. */
  recheck: {
    value: Choice | null;
    sending: Choice | null;
    onPick: (choice: Choice) => Promise<boolean>;
  } | null;
  callSending: boolean;
  onCall: (active: boolean) => void;
  timer: TimerView | null;
  clockOffset: number;
  /** Open the full-screen group mark (only offered when there is someone to find). */
  onFind: (() => void) | null;
  sending: boolean;
  disabled: boolean;
  onDone: () => void;
  onChatSend: (text: string) => Promise<boolean>;
}) {
  const c = studentCopy.match;
  const theme = matchTheme(info);
  return (
    <div className="flex flex-1 flex-col">
      <h1 className="text-center text-2xl font-extrabold tracking-tight text-balance">
        {c.heading(title)}
      </h1>
      {timer ? <TeachTimer timer={timer} clockOffset={clockOffset} /> : null}

      <div
        className={cn(
          'mt-5 animate-pop-in rounded-xl px-5 py-6 text-center ring-2 ring-inset',
          BOX[theme],
        )}
        aria-live="polite"
      >
        <div className="text-base font-extrabold">
          {info.groupType === 'all_help' ? (
            <span className="text-2xl">{c.classWide}</span>
          ) : (
            <span className="inline-flex items-center gap-3">
              <GroupMarkBadge groupNo={info.groupNo} size="lg" />
              <span>
                {c.group}
                <b className="tnum ml-1 align-[-0.12em] text-6xl leading-none">{info.groupNo}</b>
              </span>
            </span>
          )}
        </div>
        <p className="mt-3 flex items-center justify-center gap-2 text-xl font-extrabold">
          {info.groupType === 'all_help' ? (
            <Glyph name="people" className="size-7" />
          ) : info.myRole === 'teach' ? (
            <MoodFace mood="ok" className="size-8" />
          ) : info.myRole === 'learn' ? (
            <MoodFace mood="help" className="size-8" />
          ) : (
            <Glyph name="pair" className="size-7" />
          )}
          {matchHeadline(info)}
        </p>

        {info.groupType !== 'all_help' ? (
          <ul className="mt-4 flex flex-col gap-2">
            {info.partners.length === 0 ? (
              <li className="rounded-lg bg-surface/90 px-4 py-3 text-lg font-extrabold text-ink">
                {c.noPartners}
              </li>
            ) : (
              info.partners.map((p, i) => (
                <li
                  key={`${p.name}-${i}`}
                  className="flex flex-col rounded-lg bg-surface/90 px-4 py-3 text-ink shadow-soft"
                >
                  <span className="text-lg font-extrabold wrap-anywhere">
                    {p.name}
                    {c.nameSuffix}
                  </span>
                  <span className="text-sm font-bold text-muted">
                    {partnerRoleLabel(p.role, info.myRole)}
                  </span>
                </li>
              ))
            )}
          </ul>
        ) : null}

        {onFind ? (
          <button
            type="button"
            onClick={onFind}
            className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg bg-surface/90 px-4 py-3 text-ink shadow-soft transition-transform active:scale-[0.98]"
            aria-label={`${c.findOpen}${commonCopy.paren(groupMark(info.groupNo).label)}`}
          >
            <Glyph name="megaphone" className="size-6 text-brand" />
            <span className="text-left">
              <span className="block font-extrabold">{c.findOpen}</span>
              <span className="block text-xs font-bold text-pretty text-muted">
                {c.findOpenSub}
              </span>
            </span>
          </button>
        ) : null}
      </div>

      {info.partners.length > 0 ? (
        <GroupChat
          messages={info.chat}
          groupLabel={info.groupType === 'all_help' ? c.classWide : `${c.group} ${info.groupNo}`}
          disabled={disabled}
          onSend={onChatSend}
        />
      ) : null}

      <div className="mt-auto flex flex-col gap-3 pt-6">
        {info.done ? (
          <>
            {recheck ? (
              <Recheck
                value={recheck.value}
                sending={recheck.sending}
                disabled={disabled}
                onPick={recheck.onPick}
              />
            ) : null}
            <m.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-lg bg-ok-soft px-4 py-4 text-center font-extrabold text-ok-ink"
              role="status"
            >
              <Glyph name="check" className="mr-1.5 size-5" />
              {c.doneMessage}
              <br />
              <small className="text-sm font-bold opacity-85">{c.doneSub}</small>
            </m.div>
          </>
        ) : (
          <>
            {/* The class-wide group is already with the teacher. */}
            {info.groupType !== 'all_help' ? (
              <HelpCall
                calling={info.helpCalledAt !== null}
                order={info.helpOrder}
                sending={callSending}
                disabled={disabled}
                onCall={onCall}
              />
            ) : null}
            <Button
              variant="ok"
              size="xl"
              block
              loading={sending}
              disabled={disabled}
              onClick={onDone}
              icon={<Glyph name="highFive" className="size-7" />}
            >
              {c.done}
            </Button>
          </>
        )}
      </div>
    </div>
  );
}
