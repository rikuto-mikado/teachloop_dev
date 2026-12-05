import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { CompactSelect } from './CompactSelect';
import { Popover } from './Popover';
import { layoutRows, verticalNeighbour } from './selectLayout';

const SIZES = [
  { value: '', label: 'おまかせ', hint: '2〜3人のペア・小グループ（おすすめ）' },
  { value: '3', label: '3人' },
  { value: '4', label: '4人' },
  { value: '5', label: '5人' },
  { value: '6', label: '6人' },
];

function Controlled({
  onChange,
  initial = '',
}: {
  onChange: (v: string) => void;
  initial?: string;
}) {
  const [value, setValue] = useState(initial);
  return (
    <CompactSelect
      label="グループの人数"
      value={value}
      options={SIZES}
      columns={4}
      lead
      onChange={(v) => {
        setValue(v);
        onChange(v);
      }}
    />
  );
}

const combobox = () => screen.getByRole('combobox', { name: 'グループの人数' });
const activeOption = () => {
  const id = combobox().getAttribute('aria-activedescendant');
  return id ? document.getElementById(id) : null;
};

describe('selectLayout', () => {
  it('puts a lead option on its own row, then fills rows of `columns`', () => {
    expect(layoutRows(5, 4, true)).toEqual([[0], [1, 2, 3, 4]]);
    expect(layoutRows(5, 3, false)).toEqual([
      [0, 1, 2],
      [3, 4],
    ]);
    expect(layoutRows(3, 1, false)).toEqual([[0], [1], [2]]);
  });

  it('moves up and down to the nearest tile on screen', () => {
    const timer = layoutRows(5, 3, false); // 1 2 3 / 5 10 (stretched)
    expect(verticalNeighbour(timer, 0, 1)).toBe(3);
    expect(verticalNeighbour(timer, 2, 1)).toBe(4);
    expect(verticalNeighbour(timer, 4, -1)).toBe(2);
    expect(verticalNeighbour(timer, 1, -1)).toBe(1); // top row: stays
    const sizes = layoutRows(5, 4, true);
    expect(verticalNeighbour(sizes, 0, 1)).toBe(1); // out of the lead row: its start
    expect(verticalNeighbour(sizes, 3, -1)).toBe(0);
  });
});

describe('CompactSelect', () => {
  it('opens a listbox on the page (portal) with the selected option marked', async () => {
    render(<Controlled onChange={vi.fn()} />);
    expect(combobox()).toHaveTextContent('おまかせ');
    expect(combobox()).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(combobox());
    const list = screen.getByRole('listbox', { name: 'グループの人数' });
    expect(list.closest('[data-select-portal]')?.parentElement).toBe(document.body);
    expect(combobox()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('option', { name: /おまかせ/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByText('2〜3人のペア・小グループ（おすすめ）')).toBeInTheDocument();
    expect(screen.getAllByRole('option')).toHaveLength(5);
  });

  it('chooses an option with a tap, closes and keeps the focus on the trigger', async () => {
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    await userEvent.click(combobox());
    await userEvent.click(screen.getByRole('option', { name: '4人' }));
    expect(onChange).toHaveBeenCalledWith('4');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(combobox()).toHaveTextContent('4人');
    expect(combobox()).toHaveFocus();
  });

  it('does not report the value that is already selected', async () => {
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} initial="5" />);
    await userEvent.click(combobox());
    await userEvent.click(screen.getByRole('option', { name: '5人' }));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('is driven by the keyboard: arrows, Home / End, typing, Enter and Esc', async () => {
    const onChange = vi.fn();
    render(<Controlled onChange={onChange} />);
    combobox().focus();
    await userEvent.keyboard('{ArrowDown}');
    expect(combobox()).toHaveAttribute('aria-expanded', 'true');
    expect(activeOption()).toHaveTextContent('おまかせ');
    await userEvent.keyboard('{ArrowDown}');
    expect(activeOption()).toHaveTextContent('3人');
    await userEvent.keyboard('{ArrowRight}{ArrowRight}');
    expect(activeOption()).toHaveTextContent('5人');
    await userEvent.keyboard('{End}');
    expect(activeOption()).toHaveTextContent('6人');
    await userEvent.keyboard('{Home}');
    expect(activeOption()).toHaveTextContent('おまかせ');
    await userEvent.keyboard('4');
    expect(activeOption()).toHaveTextContent('4人');
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
    expect(combobox()).toHaveFocus();

    await userEvent.keyboard('{Enter}');
    await userEvent.keyboard('{ArrowDown}{ArrowRight}{Enter}');
    expect(onChange).toHaveBeenCalledWith('4');
    expect(combobox()).toHaveTextContent('4人');
  });

  it('does not open while disabled', async () => {
    render(
      <CompactSelect
        label="時間"
        value="60"
        options={[{ value: '60', label: '1分' }]}
        disabled
        onChange={vi.fn()}
      />,
    );
    const trigger = screen.getByRole('combobox', { name: '時間' });
    expect(trigger).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(trigger);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('never closes the Popover it is opened from (tap, Esc)', async () => {
    const onChange = vi.fn();
    render(
      <Popover label="グループの設定" trigger={(props) => <button {...props}>設定</button>}>
        <Controlled onChange={onChange} />
      </Popover>,
    );
    await userEvent.click(screen.getByRole('button', { name: '設定' }));
    expect(screen.getByRole('dialog', { name: 'グループの設定' })).toBeInTheDocument();

    await userEvent.click(combobox());
    await userEvent.click(screen.getByRole('option', { name: '3人' }));
    expect(onChange).toHaveBeenCalledWith('3');
    expect(screen.getByRole('dialog', { name: 'グループの設定' })).toBeInTheDocument();

    // Esc closes the picker only; a second Esc closes the panel.
    await userEvent.click(combobox());
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'グループの設定' })).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'グループの設定' })).not.toBeInTheDocument();
  });

  it('closes on a tap outside without choosing', async () => {
    const onChange = vi.fn();
    render(
      <>
        <Controlled onChange={onChange} />
        <p>outside</p>
      </>,
    );
    await userEvent.click(combobox());
    await userEvent.click(screen.getByText('outside'));
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });
});
