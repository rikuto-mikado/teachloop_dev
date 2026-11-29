import { m } from 'motion/react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import type { MatchInfo } from '@/types/protocol';
import { studentCopy } from './copy';
import { GroupChat } from './GroupChat';
import { matchHeadline, matchTheme, partnerRoleLabel, type MatchTheme } from './logic';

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
}: {
  title: string;
  info: MatchInfo;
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
            <>
              {c.group}
              <b className="tnum ml-1 align-[-0.12em] text-6xl leading-none">{info.groupNo}</b>
            </>
          )}
        </div>
        <p className="mt-3 text-xl font-extrabold">{matchHeadline(info)}</p>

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
                  <span className="text-lg font-extrabold break-all">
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
      </div>

      {info.partners.length > 0 ? (
        <GroupChat
          messages={info.chat}
          groupLabel={info.groupType === 'all_help' ? c.classWide : `${c.group} ${info.groupNo}`}
          disabled={disabled}
          onSend={onChatSend}
        />
      ) : null}

      <div className="mt-auto pt-6">
        {info.done ? (
          <m.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-lg bg-ok-soft px-4 py-4 text-center font-extrabold text-ok-ink"
            role="status"
          >
            {c.doneMessage}
            <br />
            <small className="text-sm font-bold opacity-85">{c.doneSub}</small>
          </m.div>
        ) : (
          <Button
            variant="ok"
            size="xl"
            block
            loading={sending}
            disabled={disabled}
            onClick={onDone}
          >
            {c.done}
          </Button>
        )}
      </div>
    </div>
  );
}
