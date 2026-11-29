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
}: {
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

  return (
    <div className="flex flex-1 flex-col items-center text-center">
      <HeroIcon name={c.glyph} tone="ok" className="mt-4 mb-4" />
      <h1 className="text-2xl font-extrabold tracking-tight">{c.title}</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted">
        {c.sub[0]}
        <br />
        {c.sub[1]}
      </p>

      {finalRecheck ? (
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
      ) : null}

      {record.length > 0 ? (
        <section className="mt-6 w-full text-left" aria-labelledby="record-title">
          <h2
            id="record-title"
            className="flex items-center gap-2 text-base font-extrabold text-ink"
          >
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
      ) : null}

      <p className="mt-5 rounded-lg bg-surface-2 px-4 py-3 text-sm text-muted">{c.note}</p>
      <div className="mt-auto w-full pt-8">
        <Button variant="secondary" block onClick={onRename}>
          {c.rename}
        </Button>
      </div>
    </div>
  );
}
