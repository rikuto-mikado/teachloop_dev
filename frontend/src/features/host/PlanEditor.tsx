import { ArrowDown, ArrowUp, Check, CornerDownLeft, Plus, Trash2 } from 'lucide-react';
import { Glyph } from '@/components/icons/Glyph';
import { AnimatePresence, m } from 'motion/react';
import { useRef, useState, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { useFeedback } from '@/components/ui/feedback-context';
import { Modal } from '@/components/ui/Modal';
import { cn } from '@/lib/cn';
import { PLAN_MAX_ITEMS, TITLE_MAX_LEN, type PlanItem } from '@/types/protocol';
import { hostCopy } from './copy';
import { cleanTitleInput } from './logic';
import { newPlanItemId, splitPastedTitles } from './plan';

interface Row {
  id: string;
  title: string;
  usedInRound: number | null;
}

/**
 * The question plan editor. Works on a local draft (the live plan can change underneath,
 * e.g. when a question is asked) and saves the whole list at once; the server keeps each
 * item's "asked" mark by id, so reordering and inserting mid-class are safe.
 */
export function PlanEditor({
  open,
  plan,
  onClose,
  onSave,
}: {
  open: boolean;
  plan: PlanItem[];
  onClose: () => void;
  onSave: (items: { id: string; title: string }[]) => Promise<boolean>;
}) {
  const c = hostCopy.plan;
  const { confirm, toast } = useFeedback();
  const [rows, setRows] = useState<Row[]>([]);
  const [initial, setInitial] = useState('');
  const [entry, setEntry] = useState('');
  const [saving, setSaving] = useState(false);
  const addRef = useRef<HTMLInputElement | null>(null);

  // Fresh draft on every open (derived state, no effect needed).
  const [wasOpen, setWasOpen] = useState(false);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) {
      const fresh = plan.map((p) => ({ ...p }));
      setRows(fresh);
      setInitial(serialize(fresh));
      setEntry('');
    }
  }

  const cleanedRows = rows
    .map((r) => ({ id: r.id, title: cleanTitleInput(r.title) }))
    .filter((r) => r.title);
  const dirty = serialize(rows) !== initial || cleanTitleInput(entry) !== '';
  const full = rows.length >= PLAN_MAX_ITEMS;

  const add = (titles: string[]) => {
    const cleaned = titles.map(cleanTitleInput).filter(Boolean);
    if (cleaned.length === 0) return;
    const room = PLAN_MAX_ITEMS - rows.length;
    if (cleaned.length > room) toast(c.full(PLAN_MAX_ITEMS), 'error');
    const accepted = cleaned.slice(0, Math.max(0, room));
    setRows((prev) => [
      ...prev,
      ...accepted.map((title) => ({ id: newPlanItemId(), title, usedInRound: null })),
    ]);
    setEntry('');
  };

  const move = (index: number, delta: -1 | 1) => {
    setRows((prev) => {
      const target = index + delta;
      if (target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [row] = next.splice(index, 1);
      if (row) next.splice(target, 0, row);
      return next;
    });
  };

  const requestClose = async () => {
    if (saving) return;
    if (dirty && !(await confirm({ ...c.discardConfirm, tone: 'danger' }))) return;
    onClose();
  };

  const save = async () => {
    // Text still sitting in the "add" box is almost certainly meant to be saved too.
    const pending = cleanTitleInput(entry);
    const items = pending
      ? [...cleanedRows, { id: newPlanItemId(), title: pending }].slice(0, PLAN_MAX_ITEMS)
      : cleanedRows;
    setSaving(true);
    const ok = await onSave(items);
    setSaving(false);
    if (ok) {
      toast(c.saved, 'success');
      onClose();
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => void requestClose()}
      title={
        <span className="flex items-center gap-2">
          <Glyph name="list" className="size-6 text-ok" />
          {c.title}
        </span>
      }
      description={c.description}
      size="md"
      initialFocus={addRef}
      footer={
        <div className="flex w-full flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={() => void requestClose()} disabled={saving}>
            {c.cancel}
          </Button>
          <Button onClick={() => void save()} loading={saving} icon={<Check aria-hidden="true" />}>
            {c.save(cleanedRows.length + (cleanTitleInput(entry) ? 1 : 0))}
          </Button>
        </div>
      }
    >
      <ol className="flex flex-col gap-2" aria-label={c.title}>
        <AnimatePresence initial={false}>
          {rows.map((row, index) => (
            <m.li
              key={row.id}
              layout="position"
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, height: 0, marginTop: 0 }}
              transition={{ duration: 0.18 }}
              className={cn(
                'flex items-center gap-2 rounded-md p-1.5 pl-2 ring-1 ring-inset',
                row.usedInRound !== null ? 'bg-surface-2 ring-line' : 'bg-surface ring-line-strong',
              )}
            >
              <span
                className={cn(
                  'tnum grid size-7 shrink-0 place-items-center rounded-full text-xs font-extrabold',
                  row.usedInRound !== null
                    ? 'bg-ok text-white dark:text-canvas'
                    : 'bg-brand-soft text-brand-ink',
                )}
                aria-hidden="true"
              >
                {row.usedInRound !== null ? <Check className="size-3.5" /> : index + 1}
              </span>
              <div className="min-w-0 flex-1">
                <input
                  value={row.title}
                  maxLength={TITLE_MAX_LEN}
                  aria-label={hostCopy.misc.planItemAria(index + 1)}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((r) => (r.id === row.id ? { ...r, title: e.target.value } : r)),
                    )
                  }
                  className={cn(
                    'h-10 w-full rounded-sm bg-transparent px-2 font-bold text-ink outline-none focus:bg-surface focus:ring-2 focus:ring-brand',
                    row.usedInRound !== null && 'text-muted',
                    !cleanTitleInput(row.title) && 'ring-2 ring-danger/50',
                  )}
                />
                {row.usedInRound !== null ? (
                  <span className="block px-2 pb-0.5 text-xs font-bold text-ok-ink">
                    {c.used(row.usedInRound)}
                  </span>
                ) : null}
              </div>
              <div className="flex shrink-0 items-center">
                <IconButton label={c.moveUp} disabled={index === 0} onClick={() => move(index, -1)}>
                  <ArrowUp className="size-4" />
                </IconButton>
                <IconButton
                  label={c.moveDown}
                  disabled={index === rows.length - 1}
                  onClick={() => move(index, 1)}
                >
                  <ArrowDown className="size-4" />
                </IconButton>
                <IconButton
                  label={c.remove}
                  tone="danger"
                  onClick={() => setRows((prev) => prev.filter((r) => r.id !== row.id))}
                >
                  <Trash2 className="size-4" />
                </IconButton>
              </div>
            </m.li>
          ))}
        </AnimatePresence>
      </ol>

      {rows.length === 0 ? (
        <p className="mb-1 rounded-md border-2 border-dashed border-line px-4 py-5 text-center text-sm font-bold text-faint">
          {c.empty}
        </p>
      ) : null}

      <form
        className="mt-3 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          add([entry]);
        }}
      >
        <div className="relative min-w-0 flex-1">
          <input
            ref={addRef}
            value={entry}
            disabled={full}
            maxLength={TITLE_MAX_LEN}
            onChange={(e) => setEntry(e.target.value)}
            onPaste={(e) => {
              const lines = splitPastedTitles(e.clipboardData.getData('text'));
              if (lines.length > 1) {
                e.preventDefault();
                add(lines);
              }
            }}
            placeholder={full ? c.full(PLAN_MAX_ITEMS) : c.addPlaceholder}
            aria-label={c.addPlaceholder}
            enterKeyHint="enter"
            autoComplete="off"
            className="h-12 w-full rounded-md bg-surface px-3 pr-10 font-bold text-ink shadow-soft ring-2 ring-line outline-none ring-inset placeholder:text-sm placeholder:font-medium placeholder:text-faint focus:ring-brand disabled:opacity-60"
          />
          <CornerDownLeft
            className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-faint"
            aria-hidden="true"
          />
        </div>
        <Button
          type="submit"
          variant="secondary"
          size="lg"
          className="h-12"
          disabled={full || !cleanTitleInput(entry)}
          icon={<Plus aria-hidden="true" />}
        >
          {c.add}
        </Button>
      </form>
      <p className="mt-2 flex items-center justify-between gap-3 text-xs font-bold text-faint">
        <span>{c.pasteHint}</span>
        <span className="tnum shrink-0">
          {rows.length} / {PLAN_MAX_ITEMS}
        </span>
      </p>
    </Modal>
  );
}

function IconButton({
  label,
  onClick,
  disabled,
  tone,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  tone?: 'danger';
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        'grid size-9 place-items-center rounded-sm text-muted transition-colors disabled:opacity-30',
        tone === 'danger'
          ? 'hover:bg-danger-soft hover:text-danger-ink'
          : 'hover:bg-surface-3 hover:text-ink',
      )}
    >
      {children}
    </button>
  );
}

function serialize(rows: Row[]): string {
  return JSON.stringify(rows.map((r) => [r.id, r.title]));
}
