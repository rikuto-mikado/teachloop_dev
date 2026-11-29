import { useContext, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { PrivacyContext } from './privacy-context';

/** A student name that is blurred in privacy (projector) mode. */
export function PrivateName({ children, className }: { children: ReactNode; className?: string }) {
  const hidden = useContext(PrivacyContext);
  return (
    <span
      className={cn(
        'transition-[filter] duration-(--duration-base)',
        hidden && 'blur-[7px] select-none',
        className,
      )}
      aria-hidden={hidden || undefined}
    >
      {children}
    </span>
  );
}
