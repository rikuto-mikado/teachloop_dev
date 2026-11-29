import { Spinner } from './ui/Spinner';

export function PageSpinner({ label = '読み込み中…' }: { label?: string }) {
  return (
    <div className="grid min-h-dvh place-items-center text-brand" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-3 text-sm font-bold text-muted">
        <Spinner className="text-3xl text-brand" />
        {label}
      </div>
    </div>
  );
}
