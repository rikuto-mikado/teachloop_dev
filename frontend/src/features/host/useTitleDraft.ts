import { useRef, useState, type ComponentProps } from 'react';
import type { TeacherView } from '@/types/protocol';
import { hostCopy } from './copy';
import { cleanTitleInput } from './logic';
import { upcoming } from './plan';
import type { QuestionTitleField } from './QuestionTitleField';

type FieldProps = Omit<ComponentProps<typeof QuestionTitleField>, 'id' | 'label' | 'onOpenPlan'>;

/**
 * The required question title for the next step (start in the lobby, next round in class),
 * shared by the control bar and the in-class bar.
 *
 * The draft survives live updates and is reset only when status/round changes. With a
 * question plan, the next planned question is filled in (and linked, so the server marks it
 * as asked). A plan edit refreshes the suggestion only while the field still holds untouched
 * auto-filled text — never over what the teacher typed.
 */
export function useTitleDraft(view: TeacherView, locked: boolean) {
  const needsTitle = view.status === 'WAITING' || view.status === 'MATCHED';
  const queue = upcoming(view.plan);
  const next = queue[0] ?? null;
  const inputRef = useRef<HTMLInputElement | null>(null);

  const phaseKey = `${view.status}:${view.round}`;
  const suggestionKey = next ? `${next.id}:${next.title}` : '';
  const [draft, setDraft] = useState('');
  const [linkedId, setLinkedId] = useState<string | null>(null);
  const [autoText, setAutoText] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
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
    setError(null);
    setShakeKey(0);
    fillFromPlan();
  } else if (seenSuggestion !== suggestionKey) {
    setSeenSuggestion(suggestionKey);
    if (draft === '' || draft === autoText) fillFromPlan();
  }

  const title = cleanTitleInput(draft);

  const changeDraft = (value: string) => {
    setDraft(value);
    setAutoText(null);
    if (!cleanTitleInput(value)) setLinkedId(null);
    if (error) setError(null);
  };

  const pickPlanItem = (id: string) => {
    const item = view.plan.find((p) => p.id === id);
    if (!item) return;
    setDraft(item.title);
    setLinkedId(item.id);
    setAutoText(item.title);
    if (error) setError(null);
  };

  // Only a still-upcoming item is sent; anything else is just a typed title.
  const typedPlanItemId =
    linkedId !== null && queue.some((p) => p.id === linkedId) ? linkedId : undefined;
  // Locked (demo): always the next planned question, exactly as written.
  const sendTitle = locked ? (next?.title ?? '') : title;
  const planItemId = locked ? next?.id : typedPlanItemId;
  /** Demo questions used up: the next step is ending the lesson. */
  const lockedOut = locked && needsTitle && !next;
  const blocked = needsTitle && !lockedOut && !sendTitle;

  /** Blocked attempt: explain, shake and focus instead of failing silently. */
  const requireTitle = (): boolean => {
    if (!blocked) return true;
    setError(hostCopy.control.titleRequired);
    setShakeKey((k) => k + 1);
    inputRef.current?.focus();
    return false;
  };

  const questionNumber = view.status === 'WAITING' ? 1 : view.round + 1;
  const label =
    view.status === 'WAITING'
      ? hostCopy.control.titleLabelFirst
      : hostCopy.control.titleLabelNext(view.round);

  const fieldProps: FieldProps = {
    inputRef,
    value: draft,
    cleaned: title,
    onChange: changeDraft,
    onQuickFill: (text) => {
      changeDraft(text);
      setLinkedId(null);
    },
    questionNumber,
    error,
    shakeKey,
    suggestions: queue.filter((p) => p.id !== typedPlanItemId).slice(0, 3),
    onPickSuggestion: pickPlanItem,
    linked: typedPlanItemId !== undefined,
    planLeft: queue.length,
    planTotal: view.plan.length,
  };

  return {
    needsTitle,
    next,
    phaseKey,
    inputRef,
    label,
    questionNumber,
    /** What will be sent (cleaned; the fixed plan item in demo). */
    sendTitle,
    planItemId,
    lockedOut,
    blocked,
    requireTitle,
    fieldProps,
  };
}
