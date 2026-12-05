import { m } from 'motion/react';
import { useState } from 'react';
import { GroupMarkBadge } from '@/components/group/GroupMarkBadge';
import { Glyph, MoodFace } from '@/components/icons/Glyph';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { groupMark } from '@/lib/groupMark';
import type { Choice, MatchInfo, SquadView, TimerView } from '@/types/protocol';
import { studentCopy } from './copy';
import { GroupChat, GroupChatPanel } from './GroupChat';
import { useKeptMessages } from './useKeptMessages';
import { HelpCall } from './HelpCall';
import { PeerCall, Reveal } from './PeerCall';
import { SquadPanel, type SquadActions } from './Squad';
import { Recheck } from './Recheck';
import { CheckProgress, CheckWaiting, PartnerCheck } from './GroupCheck';
import { checkStage, matchHeadline, matchTheme, partnerRoleLabel, type MatchTheme } from './logic';
import { TeachTimer } from './TeachTimer';
import { commonCopy } from '@/lib/commonCopy';
import { useMediaQuery, WIDE_QUERY } from '@/lib/useMediaQuery';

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
  onCheck,
  onChatSend,
  timer,
  clockOffset,
  onFind,
  recheck,
  callSending,
  onCall,
  helpCallEnabled,
  peer,
  squad,
  onVisitChatSend,
}: {
  title: string;
  info: MatchInfo;
  /** 先生をよぶ is on: otherwise the button is left out (and comes back when turned on). */
  helpCallEnabled: boolean;
  /** おたすけ隊をよぶ, when the squad is on for this room (null = off). */
  peer: { sending: boolean; onCall: (active: boolean) => void } | null;
  /** おたすけ隊 (helper side): once this student's own group is done and the squad is on. */
  squad: (SquadActions & { view: SquadView; helpedCount: number }) | null;
  /** A visiting helper writes in the visited group's chat. */
  onVisitChatSend: (text: string) => Promise<boolean>;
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
  /** 教え合い完了: check off (true) or undo while partners are still working (false). */
  onCheck: (checked: boolean) => void;
  onChatSend: (text: string) => Promise<boolean>;
}) {
  const c = studentCopy.match;
  const theme = matchTheme(info);
  const stage = checkStage(info);
  const groupLabel = info.groupType === 'all_help' ? c.classWide : `${c.group} ${info.groupNo}`;
  const groupKey = `${info.groupNo}:${info.partners.map((p) => p.name).join('|')}`;

  // Wide screens put the chat next to the group card, always open. Once it has been shown
  // for this group it stays (read-only) if the teacher turns chat off — like the phone's
  // open sheet — so nobody loses the conversation mid-sentence. Derived during render.
  const wide = useMediaQuery(WIDE_QUERY);
  const [chatShownFor, setChatShownFor] = useState<string | null>(
    info.chat !== null ? groupKey : null,
  );
  if (info.chat !== null && chatShownFor !== groupKey) setChatShownFor(groupKey);
  const chatPanel = wide && info.partners.length > 0 && chatShownFor === groupKey;
  const keptChat = useKeptMessages(info.chat);
  // おたすけ隊: while visiting another group, its chat is the one that matters (wide: in
  // the panel beside the card; phones: inside the visit card).
  const visit = squad?.view.visit ?? null;
  const keptVisitChat = useKeptMessages(visit?.chat ?? null);
  const visitPanel = visit !== null && visit.chat !== null;
  const visitLabel = visit ? studentCopy.squad.chatLabel(visit.groupNo) : '';
  // The call buttons share the list's gap: each carries it inside (so it can fold away
  // smoothly), and their wrapper takes it back (see Reveal).
  const gap = chatPanel ? 'pb-3 short:pb-2' : 'pb-3';
  const takeBack = chatPanel ? '-mb-3 short:-mb-2' : '-mb-3';
  const groupWorking = info.groupType !== 'all_help';

  const heading = (
    <>
      {/* Beside the chat the question already sits in the wide header bar: keep the page
          heading for screen readers only, and give the space to the group. */}
      <h1
        className={cn(
          'text-center text-2xl font-extrabold tracking-tight text-balance',
          chatPanel && 'sr-only',
        )}
      >
        {c.heading(title)}
      </h1>
      {timer ? (
        <TeachTimer
          timer={timer}
          clockOffset={clockOffset}
          className={chatPanel ? 'mt-0 mb-4 short:mb-3 tall:mb-5' : undefined}
        />
      ) : null}
    </>
  );

  const roleIcon =
    info.groupType === 'all_help' ? (
      <Glyph name="people" className="size-7" />
    ) : info.myRole === 'teach' ? (
      <MoodFace mood="ok" className="size-8" />
    ) : info.myRole === 'learn' ? (
      <MoodFace mood="help" className="size-8" />
    ) : (
      <Glyph name="pair" className="size-7" />
    );

  // Beside the chat: mark, number and role on one balanced row, so the whole card and the
  // actions below fit one laptop screen.
  const wideHeader = (
    <div className="flex items-center gap-4 text-left">
      {info.groupType === 'all_help' ? (
        <span className="grid size-16 shrink-0 place-items-center rounded-md bg-surface/90 shadow-soft">
          <Glyph name="people" className="size-9" />
        </span>
      ) : (
        <GroupMarkBadge groupNo={info.groupNo} size="lg" />
      )}
      <div className="min-w-0 flex-1">
        <p className="font-extrabold">
          {info.groupType === 'all_help' ? (
            <span className="text-2xl leading-tight">{c.classWide}</span>
          ) : (
            <>
              {c.group}
              <b className="tnum ml-1.5 align-[-0.1em] text-5xl leading-none tall:text-6xl">
                {info.groupNo}
              </b>
            </>
          )}
        </p>
        <p className="mt-1 flex items-center gap-2 text-lg leading-snug font-extrabold text-pretty">
          {info.groupType === 'all_help' ? null : roleIcon}
          {matchHeadline(info)}
        </p>
      </div>
    </div>
  );

  const groupBox = (
    <div
      className={cn(
        'animate-pop-in rounded-xl px-5 text-center ring-2 ring-inset',
        chatPanel ? 'py-5 short:py-4 tall:px-6 tall:py-7' : 'mt-5 py-6',
        BOX[theme],
      )}
      aria-live="polite"
    >
      {chatPanel ? (
        wideHeader
      ) : (
        <>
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
            {roleIcon}
            {matchHeadline(info)}
          </p>
        </>
      )}

      {info.groupType !== 'all_help' ? (
        <ul
          className={cn('mt-4 flex flex-col gap-2', chatPanel && 'short:mt-3 tall:mt-5 tall:gap-3')}
        >
          {info.partners.length === 0 ? (
            <li className="rounded-lg bg-surface/90 px-4 py-3 text-lg font-extrabold text-ink">
              {c.noPartners}
            </li>
          ) : (
            info.partners.map((p, i) => (
              <li
                key={`${p.name}-${i}`}
                className={cn(
                  'flex items-center gap-3 rounded-lg bg-surface/90 py-3 pr-3 pl-4 text-left text-ink shadow-soft',
                  chatPanel && 'tall:py-4',
                )}
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="text-lg font-extrabold wrap-anywhere">
                    {p.name}
                    {c.nameSuffix}
                  </span>
                  <span className="text-sm font-bold text-muted">
                    {partnerRoleLabel(p.role, info.myRole)}
                  </span>
                </span>
                {/* Who has tapped 教え合い完了, so a partner notices and doesn't forget. */}
                <PartnerCheck checked={p.checked} />
              </li>
            ))
          )}
        </ul>
      ) : null}

      {onFind ? (
        <button
          type="button"
          onClick={onFind}
          className={cn(
            'flex w-full items-center justify-center gap-2 rounded-lg bg-surface/90 px-4 py-3 text-ink shadow-soft transition-transform active:scale-[0.98]',
            chatPanel ? 'mt-3 short:py-2.5 tall:mt-4 tall:py-4' : 'mt-4',
          )}
          aria-label={`${c.findOpen}${commonCopy.paren(groupMark(info.groupNo).label)}`}
        >
          <Glyph name="megaphone" className="size-6 text-brand" />
          <span className="text-left">
            <span className="block font-extrabold">{c.findOpen}</span>
            <span className="block text-xs font-bold text-pretty text-muted">{c.findOpenSub}</span>
          </span>
        </button>
      ) : null}
    </div>
  );

  const actions = (
    <div
      className={cn(
        'mt-auto flex flex-col gap-3',
        chatPanel ? 'pt-5 short:gap-2 short:pt-4' : 'pt-6',
      )}
    >
      {stage === 'finished' ? (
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
            className={cn(
              'rounded-lg bg-ok-soft text-center font-extrabold text-ok-ink',
              // Beside a helper's card the done note steps back to one compact line.
              squad?.view.status === 'helping' ? 'px-4 py-2.5 text-sm' : 'px-4 py-4',
            )}
            role="status"
          >
            <Glyph name="check" className="mr-1.5 size-5" />
            {c.doneMessage}
            <br />
            <small className="text-sm font-bold opacity-85">{c.doneSub}</small>
            {/* Class-wide group: each check-off is individual, so show how the class is
                  doing (the group itself finishes once everyone has tapped). */}
            {!info.done ? (
              <small className="tnum mt-1.5 block text-xs font-bold opacity-75" aria-live="polite">
                {c.check.classProgress(info.checkedCount, info.memberCount)}
              </small>
            ) : null}
          </m.div>
          {/* おたすけ隊: optional, once the own group is done (and the teacher turned it on). */}
          <div className={takeBack}>
            <Reveal show={squad !== null} gapClass={gap}>
              {squad ? (
                <SquadPanel
                  squad={squad.view}
                  helpedCount={squad.helpedCount}
                  sending={squad.sending}
                  disabled={squad.disabled}
                  onJoin={squad.onJoin}
                  onRespond={squad.onRespond}
                  onFinish={squad.onFinish}
                  visitChat={
                    visit && visitPanel && !chatPanel ? (
                      <GroupChat
                        messages={visit.chat}
                        groupLabel={visitLabel}
                        disabled={disabled}
                        onSend={onVisitChatSend}
                      />
                    ) : null
                  }
                />
              ) : null}
            </Reveal>
          </div>
        </>
      ) : (
        <>
          {/* Asking for help: the teacher and/or a peer helper, as the room allows. They
              fold in and out when the teacher switches them mid-round. The class-wide
              group is already with the teacher. */}
          <div className={takeBack}>
            <Reveal show={helpCallEnabled && groupWorking} gapClass={gap}>
              <HelpCall
                calling={info.helpCalledAt !== null}
                order={info.helpOrder}
                sending={callSending}
                disabled={disabled}
                onCall={onCall}
              />
            </Reveal>
            <Reveal show={peer !== null && groupWorking} gapClass={gap}>
              {peer ? (
                <PeerCall
                  peer={info.peerHelp}
                  standby={info.squadStandby}
                  teacherCallable={helpCallEnabled && info.helpCalledAt === null}
                  sending={peer.sending}
                  disabled={disabled}
                  onCall={peer.onCall}
                />
              ) : null}
            </Reveal>
          </div>
          {stage === 'waiting' ? (
            <CheckWaiting
              checked={info.checkedCount}
              total={info.memberCount}
              sending={sending}
              disabled={disabled}
              onUndo={() => onCheck(false)}
            />
          ) : (
            <>
              {info.memberCount > 1 ? (
                <CheckProgress
                  checked={info.checkedCount}
                  total={info.memberCount}
                  classWide={info.groupType === 'all_help'}
                />
              ) : null}
              <Button
                variant="ok"
                size="xl"
                block
                loading={sending}
                disabled={disabled}
                onClick={() => onCheck(true)}
                icon={<Glyph name="highFive" className="size-7" />}
              >
                {c.done}
              </Button>
            </>
          )}
        </>
      )}
    </div>
  );

  if (chatPanel) {
    // One screen, like the teacher's console: StudentRoom's frame locks to the viewport
    // while this layout is mounted (`data-viewport-lock`, the `viewport-lock` variant), the
    // chat fills the height and scrolls its thread, and the left column scrolls only as a
    // fallback (5+ partners, very short windows) so nothing is ever clipped.
    return (
      <div
        data-viewport-lock=""
        className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_minmax(0,1fr)] grid-rows-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,7fr)_minmax(0,6fr)] xl:gap-8"
      >
        {/* Bleed by the shadows' reach so scrolling never clips a ring, glow or focus. Its
            children never shrink: when they do not fit, the column scrolls instead of
            squashing them (the timer's overflow-hidden would let it collapse). */}
        <div className="-m-2 flex min-h-0 min-w-0 flex-col overflow-y-auto p-2 [&>*]:shrink-0">
          {heading}
          {groupBox}
          {actions}
        </div>
        {visit && visitPanel ? (
          <GroupChatPanel
            key={`visit-${visit.groupNo}`}
            list={keptVisitChat}
            live
            groupLabel={visitLabel}
            disabled={disabled}
            onSend={onVisitChatSend}
            className="h-full min-h-0 ring-2 ring-unsure/40"
          />
        ) : (
          <GroupChatPanel
            key="own"
            list={keptChat}
            live={info.chat !== null}
            groupLabel={groupLabel}
            disabled={disabled}
            onSend={onChatSend}
            className="h-full min-h-0"
          />
        )}
      </div>
    );
  }

  // Phones, tablets in portrait, and wide screens without chat: one column, kept to a
  // phone-like reading width so nothing stretches.
  return (
    <div className="flex flex-1 flex-col md:mx-auto md:w-full md:max-w-xl xl:max-w-2xl">
      {heading}
      {groupBox}
      {info.partners.length > 0 ? (
        <GroupChat
          messages={info.chat}
          groupLabel={groupLabel}
          disabled={disabled}
          onSend={onChatSend}
        />
      ) : null}
      {actions}
    </div>
  );
}
