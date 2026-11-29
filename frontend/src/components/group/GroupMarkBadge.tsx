import { cn } from '@/lib/cn';
import { groupMark, MARK_CLASSES } from '@/lib/groupMark';
import { commonCopy } from '@/lib/commonCopy';

const SIZES = {
  sm: 'size-7 rounded-[9px] text-sm',
  md: 'size-10 rounded-sm text-xl',
  lg: 'size-16 rounded-md text-4xl',
} as const;

/** The colored letter tile of a group (e.g. a red "A"). Announced as 「あかのA」. */
export function GroupMarkBadge({
  groupNo,
  size = 'md',
  className,
}: {
  groupNo: number;
  size?: keyof typeof SIZES;
  className?: string;
}) {
  const mark = groupMark(groupNo);
  const tone = MARK_CLASSES[mark.color];
  return (
    <span
      role="img"
      aria-label={commonCopy.markAria(mark.label)}
      title={mark.label}
      className={cn(
        'tnum inline-grid shrink-0 place-items-center leading-none font-black shadow-soft select-none',
        SIZES[size],
        tone.bg,
        tone.text,
        className,
      )}
    >
      {mark.letter}
    </span>
  );
}
