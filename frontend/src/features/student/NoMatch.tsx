import { HeroIcon } from '@/components/icons/HeroIcon';
import { studentCopy } from './copy';

export function NoMatch() {
  const c = studentCopy.noMatch;
  return (
    <div className="flex flex-1 flex-col items-center justify-center text-center">
      <HeroIcon name={c.glyph} tone="neutral" className="mb-4" />
      <h1 className="text-2xl font-extrabold tracking-tight">{c.title}</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted">
        {c.sub[0]}
        <br />
        {c.sub[1]}
      </p>
    </div>
  );
}
