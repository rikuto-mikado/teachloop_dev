/** Soft colour pools behind every page, so frosted panels have something to frost. */
export function AppBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="aurora pointer-events-none fixed inset-0 -z-20 print:hidden"
    />
  );
}
