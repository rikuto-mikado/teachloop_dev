import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { FeedbackProvider } from '@/components/ui/FeedbackProvider';
import type { SessionSummary as Summary } from '@/types/protocol';
import { PrivacyContext } from './privacy-context';
import { SessionSummary } from './SessionSummary';

const downloads = vi.hoisted(() => ({ blobs: [] as Blob[] }));
vi.mock('@/lib/download', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/download')>()),
  downloadBlob: (blob: Blob) => downloads.blobs.push(blob),
}));

const SUMMARY: Summary = {
  totalJoined: 2,
  roundCount: 1,
  rounds: [
    {
      round: 1,
      title: '一次関数',
      answered: 2,
      ok: 1,
      unsure: 0,
      help: 1,
      groupCount: 1,
      doneCount: 1,
      rechecked: 0,
      couldImprove: 0,
      improved: 0,
    },
  ],
  students: [
    { name: 'はな', choices: ['ok'], rechecks: [null] },
    { name: 'そら', choices: ['help'], rechecks: [null] },
  ],
  openRecheck: null,
};

function setup(projector = false) {
  render(
    <PrivacyContext.Provider value={projector}>
      <FeedbackProvider>
        <SessionSummary summary={SUMMARY} roomCode="048213" recheckEnabled={false} />
      </FeedbackProvider>
    </PrivacyContext.Provider>,
  );
  const table = screen.getAllByRole('table').at(-1);
  if (!table) throw new Error('no student table');
  return within(table);
}

const nameCell = (name: string) => screen.getByText(name).closest('[data-masked], span');

describe('SessionSummary student names', () => {
  it('opens with every name masked (hidden from screen readers too)', () => {
    const table = setup();
    for (const name of ['はな', 'そら']) {
      const cell = screen.getByText(name);
      expect(cell).toHaveAttribute('data-masked', 'true');
      expect(cell).toHaveAttribute('aria-hidden', 'true');
      expect(cell.className).toMatch(/\bblur-sm\b/);
    }
    // Row headers are announced as hidden, never by the name underneath.
    expect(table.getAllByRole('rowheader', { name: '名前（非表示）' })).toHaveLength(2);
    expect(screen.getByRole('button', { name: /名前を表示/ })).toHaveAttribute(
      'aria-pressed',
      'false',
    );
  });

  it('reveals and re-hides the names with one toggle', async () => {
    const table = setup();
    const toggle = screen.getByRole('button', { name: /名前を表示/ });
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('はな')).not.toHaveAttribute('data-masked');
    expect(table.getAllByRole('rowheader').map((th) => th.textContent)).toEqual(['はな', 'そら']);
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByText('はな')).toHaveAttribute('data-masked', 'true');
  });

  it('always prints the real names, whatever the screen shows', () => {
    setup();
    const cell = nameCell('はな');
    expect(cell?.className).toMatch(/\bprint:opacity-100\b/);
    expect(cell?.className).toMatch(/\bprint:blur-none\b/);
    expect(screen.getByRole('button', { name: /名前を表示/ }).className).toMatch(/print:hidden/);
  });

  it('keeps names hidden while projector mode is on, saying why', () => {
    setup(true);
    expect(screen.queryByRole('button', { name: /名前を表示/ })).not.toBeInTheDocument();
    expect(screen.getByText('投影モード中は名前を隠しています')).toBeInTheDocument();
    expect(screen.getByText('はな')).toHaveAttribute('data-masked', 'true');
  });

  it('downloads a CSV with the real names even while they are masked', async () => {
    setup();
    downloads.blobs.length = 0;
    await userEvent.click(screen.getByRole('button', { name: /CSV/ }));
    const csv = await downloads.blobs[0]?.text();
    expect(csv).toContain('"はな","わかった"');
    expect(csv).toContain('"そら","教えて"');
  });
});

describe('SessionSummary on a narrow phone', () => {
  it('keeps every out-of-flow label inside its scrolling table, never on the page', () => {
    // A recheck answer renders an sr-only label (position: absolute). Without a positioned
    // ancestor inside the sideways-scrolling frame it is placed against the page instead,
    // at the x of the off-screen columns, and the whole page scrolls into blank space.
    const summary: Summary = {
      ...SUMMARY,
      rounds: [SUMMARY.rounds[0]!, { ...SUMMARY.rounds[0]!, round: 2, title: '二次関数' }].map(
        (r) => ({ ...r, rechecked: 1, couldImprove: 1, improved: 1 }),
      ),
      roundCount: 2,
      students: [
        { name: 'はな', choices: ['ok', 'help'], rechecks: [null, 'ok'] },
        { name: 'そら', choices: ['help', 'unsure'], rechecks: ['ok', 'ok'] },
      ],
    };
    const { container } = render(
      <FeedbackProvider>
        <SessionSummary summary={summary} roomCode="048213" recheckEnabled />
      </FeedbackProvider>,
    );
    const outOfFlow = container.querySelectorAll('.overflow-x-auto :is(.sr-only, .absolute)');
    expect(outOfFlow.length).toBeGreaterThanOrEqual(3);
    for (const el of outOfFlow) {
      const frame = el.closest('.overflow-x-auto');
      const anchor = el.parentElement?.closest('.relative, .sticky');
      expect(frame).not.toBeNull();
      // The nearest positioned ancestor is the frame itself or inside it.
      expect(anchor && frame?.contains(anchor)).toBe(true);
    }
  });
});
