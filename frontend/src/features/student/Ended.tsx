import { Button } from '@/components/ui/Button';
import { studentCopy } from './copy';

export function Ended({ onRename }: { onRename: () => void }) {
  const c = studentCopy.ended;
  return (
    <div className="flex flex-1 flex-col items-center text-center">
      <div className="mt-4 mb-3 animate-pop-in text-6xl" aria-hidden="true">
        {c.emoji}
      </div>
      <h1 className="text-2xl font-extrabold tracking-tight">{c.title}</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted">
        {c.sub[0]}
        <br />
        {c.sub[1]}
      </p>
      <p className="mt-5 rounded-lg bg-surface-2 px-4 py-3 text-sm text-muted">{c.note}</p>
      <div className="mt-auto w-full pt-8">
        <Button variant="secondary" block onClick={onRename}>
          {c.rename}
        </Button>
      </div>
    </div>
  );
}
