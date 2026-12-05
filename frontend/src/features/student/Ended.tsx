import { ImageDown } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { GroupMarkBadge } from '@/components/group/GroupMarkBadge';
import { Glyph, MoodFace } from '@/components/icons/Glyph';
import { HeroIcon } from '@/components/icons/HeroIcon';
import { Button } from '@/components/ui/Button';
import { useFeedback } from '@/components/ui/feedback-context';
import { cn } from '@/lib/cn';
import type { Choice, RecordRow } from '@/types/protocol';
import { choiceCopy, recheckCopy, studentCopy } from './copy';
import { recordLine } from './logic';
import { Recheck } from './Recheck';
import { commonCopy } from '@/lib/commonCopy';
import { useMediaQuery, WIDE_QUERY } from '@/lib/useMediaQuery';

const CHOICE_PILL: Record<Choice, string> = {
  ok: 'bg-ok-soft text-ok-ink',
  unsure: 'bg-unsure-soft text-unsure-ink',
  help: 'bg-help-soft text-help-ink',
};

export function Ended({
  onRename,
  record,
  name,
  roomCode,
  finalRecheck,
  helpedCount,
}: {
  /** Groups this student went to help as おたすけ隊 today (celebrated when > 0). */
  helpedCount: number;
  /** The last question's もう一回チェック, still open after the class ended. */
  finalRecheck: {
    title: string;
    value: Choice | null;
    sending: Choice | null;
    disabled: boolean;
    onPick: (choice: Choice) => Promise<boolean>;
  } | null;
  onRename: () => void;
  record: RecordRow[];
  name: string;
  roomCode: string;
}) {
  const c = studentCopy.ended;
  const r = studentCopy.record;
  const { toast } = useFeedback();
  const [saving, setSaving] = useState(false);
  const split = useMediaQuery(WIDE_QUERY) && record.length > 0;

  // Draw the image ahead of time: iOS only lets a page open the share sheet right after a
  // tap, so the tap itself must not wait for drawing. The drawing code is its own chunk.
  const prepared = useRef<{ key: string; image: Promise<Blob> } | null>(null);
  const recordKey = JSON.stringify([record, name, roomCode]);
  useEffect(() => {
    if (record.length === 0 || prepared.current?.key === recordKey) return;
    const image = import('./recordImage').then((m) =>
      m.renderRecordImage(record, { name, roomCode }),
    );
    image.catch(() => undefined); // surfaced on tap instead
    prepared.current = { key: recordKey, image };
  }, [record, name, roomCode, recordKey]);

  const save = async () => {
    if (saving) return;
    setSaving(true);
    try {
      const { renderRecordImage, saveRecordImage } = await import('./recordImage');
      const ready = prepared.current?.key === recordKey ? prepared.current.image : null;
      const blob = await (ready ?? renderRecordImage(record, { name, roomCode }));
      const result = await saveRecordImage(blob, roomCode);
      if (result !== 'cancelled') toast(r.saved, 'success');
    } catch {
      toast(r.failed, 'error');
    } finally {
      setSaving(false);
    }
  };

  const hero = (
    <>
      <HeroIcon name={c.glyph} tone="ok" className="mt-4 mb-4" />
      <h1 className="text-2xl font-extrabold tracking-tight lg:text-3xl">{c.title}</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted">
        {c.sub[0]}
        <br />
        {c.sub[1]}
      </p>
      {helpedCount > 0 ? (
        <div
          className="mt-5 flex w-full animate-pop-in items-center gap-3 rounded-xl bg-unsure-soft px-4 py-3 text-left text-unsure-ink ring-1 ring-unsure/30 ring-inset"
          role="note"
        >
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-unsure text-white shadow-soft dark:text-canvas">
            <Glyph name="helper" className="size-6" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="tnum block text-lg leading-tight font-extrabold">
              {c.helped(helpedCount)}
            </span>
            <span className="block text-[13px] leading-snug font-bold opacity-85">
              {c.helpedSub(helpedCount)}
            </span>
          </span>
        </div>
      ) : null}
    </>
  );

  const recheckBlock = finalRecheck ? (
    <div className="mt-6 w-full text-left">
      <Recheck
        eyebrow={studentCopy.recheck.finalEyebrow}
        context={studentCopy.recheck.finalSub(finalRecheck.title)}
        value={finalRecheck.value}
        sending={finalRecheck.sending}
        disabled={finalRecheck.disabled}
        onPick={finalRecheck.onPick}
      />
    </div>
  ) : null;

  const recordBlock =
    record.length > 0 ? (
      <section className={cn('w-full text-left', !split && 'mt-6')} aria-labelledby="record-title">
        <h2 id="record-title" className="flex items-center gap-2 text-base font-extrabold text-ink">
          <Glyph name="notebook" className="size-5 text-brand" />
          {r.title}
        </h2>
        <ol className="mt-3 flex flex-col gap-2.5">
          {record.map((row, i) => (
            <li
              key={row.round}
              className="animate-fade-up rounded-lg bg-surface-2/70 px-4 py-3 ring-1 ring-line ring-inset"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 font-extrabold wrap-anywhere text-ink">{row.title}</p>
                {row.groupNo !== null && row.groupType !== 'all_help' ? (
                  <GroupMarkBadge groupNo={row.groupNo} size="sm" />
                ) : null}
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1">
                <span
                  className={cn(
                    'rounded-full px-2.5 py-0.5 text-xs font-extrabold',
                    CHOICE_PILL[row.choice],
                  )}
                >
                  <MoodFace mood={row.choice} className="mr-1" />
                  {choiceCopy[row.choice].label}
                </span>
                {row.recheck ? (
                  <>
                    <span className="text-xs font-extrabold text-faint" aria-hidden="true">
                      →
                    </span>
                    <span
                      className={cn(
                        'rounded-full px-2.5 py-0.5 text-xs font-extrabold',
                        CHOICE_PILL[row.recheck],
                      )}
                    >
                      <span className="sr-only">
                        {r.after}
                        {commonCopy.colon}
                      </span>
                      <MoodFace mood={row.recheck} className="mr-1" />
                      {recheckCopy[row.recheck].label}
                    </span>
                  </>
                ) : null}
                <span className="min-w-0 text-sm font-bold wrap-anywhere text-muted">
                  {recordLine(row)}
                </span>
              </div>
            </li>
          ))}
        </ol>
        <Button
          className="mt-4"
          variant="primary"
          block
          loading={saving}
          onClick={() => void save()}
          icon={<ImageDown aria-hidden="true" />}
        >
          {saving ? r.saving : r.save}
        </Button>
        <p className="mt-2 text-center text-xs text-faint">{r.saveSub}</p>
      </section>
    ) : null;

  const note = (
    <p className="mt-5 rounded-lg bg-surface-2 px-4 py-3 text-sm text-muted">{c.note}</p>
  );
  const rename = (
    <Button variant="secondary" block onClick={onRename}>
      {c.rename}
    </Button>
  );

  // Wide screens with a record: what happened today on the left, the learning record on
  // the right (it can grow long, so the left side stays in view while it scrolls).
  if (split) {
    return (
      <div className="grid flex-1 grid-cols-[minmax(0,5fr)_minmax(0,6fr)] items-start gap-8 xl:gap-10">
        <div className="sticky top-22 flex flex-col items-center text-center">
          {hero}
          {recheckBlock}
          {note}
          <div className="mt-6 w-full">{rename}</div>
        </div>
        <div className="rounded-xl bg-surface p-5 shadow-card ring-1 ring-line/70">
          {recordBlock}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col items-center text-center md:mx-auto md:w-full md:max-w-xl xl:max-w-2xl">
      {hero}
      {recheckBlock}
      {recordBlock}
      {note}
      <div className="mt-auto w-full pt-8">{rename}</div>
    </div>
  );
}
