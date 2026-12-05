import { Button } from '@/components/ui/Button';
import { studentCopy } from './copy';

export function Lobby({ count, onRename }: { count: number; onRename: () => void }) {
  const c = studentCopy.lobby;
  return (
    // Wide screens: the same calm message, centred in the larger card.
    <div className="flex flex-1 flex-col items-center text-center md:justify-center">
      <h1 className="text-2xl font-extrabold tracking-tight md:text-3xl xl:text-4xl">{c.title}</h1>
      <div className="my-8 flex items-center gap-2.5 md:my-10 md:gap-3.5" aria-hidden="true">
        <span className="size-4 animate-bounce-dot rounded-full bg-unsure [animation-delay:-0.32s] md:size-5" />
        <span className="size-4 animate-bounce-dot rounded-full bg-ok [animation-delay:-0.16s] md:size-5" />
        <span className="size-4 animate-bounce-dot rounded-full bg-help md:size-5" />
      </div>
      <p className="text-[15px] leading-relaxed text-muted md:text-base">
        {c.sub[0]}
        <br />
        {c.sub[1]}
      </p>
      <p
        className="mt-6 rounded-full bg-surface-2 px-5 py-2.5 text-[15px] font-bold text-ink-2 md:mt-8 md:px-6 md:py-3"
        aria-live="polite"
      >
        {c.counterBefore}
        <b className="tnum px-0.5 text-xl text-brand">{count}</b>
        {c.counterAfter}
      </p>
      <div className="mt-auto w-full pt-8 md:mt-12 md:w-auto md:min-w-72 md:pt-0">
        <Button variant="secondary" block onClick={onRename}>
          {c.rename}
        </Button>
      </div>
    </div>
  );
}
