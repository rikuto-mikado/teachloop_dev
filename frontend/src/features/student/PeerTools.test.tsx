import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { HelpCall } from './HelpCall';
import { Recheck } from './Recheck';

describe('HelpCall (先生をよぶ)', () => {
  it('rings, then shows the shared waiting state with a way to cancel', async () => {
    const onCall = vi.fn();
    const { rerender } = render(
      <HelpCall calling={false} order={null} sending={false} disabled={false} onCall={onCall} />,
    );
    await userEvent.click(screen.getByRole('button', { name: /先生をよぶ/ }));
    expect(onCall).toHaveBeenLastCalledWith(true);

    rerender(<HelpCall calling order={2} sending={false} disabled={false} onCall={onCall} />);
    expect(await screen.findByText('先生をよんでいます')).toBeInTheDocument();
    expect(screen.getByRole('img', { name: '先生が回る順番：2番目' })).toBeInTheDocument();
    expect(screen.getByText('前に1グループ待っているよ')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '先生をよぶのを取り消す' }));
    expect(onCall).toHaveBeenLastCalledWith(false);
  });
});

describe('Recheck (もう一回チェック)', () => {
  it('asks once, thanks, and lets the student change the answer', async () => {
    const onPick = vi.fn(() => Promise.resolve(true));
    const { rerender } = render(
      <Recheck value={null} sending={null} disabled={false} onPick={onPick} />,
    );
    expect(screen.getByText('教え合いのあと、どうなった？')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /まだむずかしい/ }));
    expect(onPick).toHaveBeenLastCalledWith('help');

    rerender(<Recheck value="help" sending={null} disabled={false} onPick={onPick} />);
    expect(screen.getByText('ありがとう！先生に伝えたよ')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: '答えを変更する' }));
    expect(screen.getByRole('button', { name: /まだむずかしい/ })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await userEvent.click(screen.getByRole('button', { name: /わかった！/ }));
    expect(onPick).toHaveBeenLastCalledWith('ok');
  });

  it('disables every choice while one is sending', () => {
    render(<Recheck value={null} sending="ok" disabled={false} onPick={vi.fn()} />);
    for (const name of [/わかった！/, /だいたいOK/, /まだむずかしい/]) {
      expect(screen.getByRole('button', { name })).toBeDisabled();
    }
  });
});
