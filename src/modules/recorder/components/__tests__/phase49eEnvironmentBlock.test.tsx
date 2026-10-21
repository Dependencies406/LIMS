/** @vitest-environment jsdom */
/**
 * phase49eEnvironmentBlock.test.tsx
 *
 * Phase 49E on the screen: no %RH row, round labels with "R{n}" under them,
 * and a round that is not required is grey, disabled and never emitted.
 */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { EnvironmentBlock } from '../EnvironmentBlock';
import type { EnvironmentRoundSetting, RoundEnvironment } from '../../../../types';

afterEach(() => {
  cleanup();
});

const SETTINGS: EnvironmentRoundSetting[] = [
  { label: 'Run 1 start' },
  { label: 'Run 1 end' },
  { label: '3′ start', requiredWhen: ['REV'] },
  { label: '3′ end', requiredWhen: ['REV'] },
];

function inputOf(name: string): HTMLInputElement {
  return screen.getByLabelText(`${name} temperature`) as HTMLInputElement;
}

describe('EnvironmentBlock — Phase 49E', () => {
  it('has no %RH row and no humidity input', () => {
    const { container } = render(<EnvironmentBlock roundCount={2} value={[]} />);
    expect(container.textContent).not.toContain('%RH');
    expect(container.querySelectorAll('tbody > tr')).toHaveLength(4); // Phase 53: Before + After, each a header row and an input row
    expect(screen.getAllByRole('spinbutton')).toHaveLength(2);
    expect(screen.queryByLabelText(/relative humidity/)).toBeNull();
  });

  it('shows each round\'s label with R{n} under it — odd rounds on Before, even rounds on After', () => {
    const { container } = render(<EnvironmentBlock roundCount={4} value={[]} roundSettings={SETTINGS} />);
    const headersOf = (band: string) =>
      Array.from(container.querySelectorAll(`tbody[data-band="${band}"] th[scope="col"]`));
    const before = headersOf('before');
    const after = headersOf('after');
    expect(before.map((h) => h.children[0].textContent)).toEqual(['Run 1 start', '3′ start']);
    expect(before.map((h) => h.children[1].textContent)).toEqual(['R1', 'R3']);
    expect(after.map((h) => h.children[0].textContent)).toEqual(['Run 1 end', '3′ end']);
    expect(after.map((h) => h.children[1].textContent)).toEqual(['R2', 'R4']);
  });

  it('a round without a label shows "Round n"; an odd count leaves the last After cell empty', () => {
    const { container } = render(
      <EnvironmentBlock roundCount={3} value={[]} roundSettings={[{ label: 'Start' }, { label: '  ' }]} />,
    );
    const headersOf = (band: string) =>
      Array.from(container.querySelectorAll(`tbody[data-band="${band}"] th[scope="col"]`));
    expect(headersOf('before').map((h) => h.children[0].textContent)).toEqual(['Start', 'Round 3']);
    expect(headersOf('after').map((h) => h.children[0].textContent)).toEqual(['Round 2']);
    const afterRows = container.querySelectorAll('tbody[data-band="after"] > tr');
    expect(afterRows[0].children).toHaveLength(3); // band label + Round 2 + an empty cell
    expect(afterRows[0].children[2].textContent).toBe('');
    expect(afterRows[1].children).toHaveLength(2); // Round 2's input + an empty cell
    expect(afterRows[1].children[1].querySelector('input')).toBeNull();
  });

  it('a round that is not required is disabled, grey and shows "–"', () => {
    render(<EnvironmentBlock roundCount={4} value={[]} roundSettings={SETTINGS} requiredRounds={[1, 2]} />);
    for (const name of ['3′ start', '3′ end']) {
      const input = inputOf(name);
      expect(input.disabled).toBe(true);
      expect(input.placeholder).toBe('–');
      expect(input.className).toContain('bg-gray-100');
    }
    for (const name of ['Run 1 start', 'Run 1 end']) {
      const input = inputOf(name);
      expect(input.disabled).toBe(false);
      expect(input.className).toContain('bg-yellow-100');
    }
  });

  it('a round that is not required is never emitted, even if a stale value was passed in', () => {
    const stale: RoundEnvironment[] = [{ roundIndex: 3, temperatureC: 22 }];
    const onChange = vi.fn();
    render(
      <EnvironmentBlock roundCount={4} value={stale} onChange={onChange} roundSettings={SETTINGS} requiredRounds={[1, 2]} />,
    );
    expect(inputOf('3′ start').value).toBe('');

    fireEvent.change(inputOf('Run 1 start'), { target: { value: '20.5' } });
    expect(onChange).toHaveBeenLastCalledWith([{ roundIndex: 1, temperatureC: 20.5 }]);
  });

  it('when every round is required, all are emitted', () => {
    const onChange = vi.fn();
    render(
      <EnvironmentBlock
        roundCount={4}
        value={[{ roundIndex: 3, temperatureC: 22 }]}
        onChange={onChange}
        roundSettings={SETTINGS}
        requiredRounds={[1, 2, 3, 4]}
      />,
    );
    expect(inputOf('3′ start').value).toBe('22');
    fireEvent.change(inputOf('3′ end'), { target: { value: '23' } });
    expect(onChange).toHaveBeenLastCalledWith([
      { roundIndex: 3, temperatureC: 22 },
      { roundIndex: 4, temperatureC: 23 },
    ]);
  });

  it('the status line counts required rounds only', () => {
    const { rerender } = render(
      <EnvironmentBlock roundCount={4} value={[{ roundIndex: 1, temperatureC: 20 }]} roundSettings={SETTINGS} requiredRounds={[1, 2]} />,
    );
    expect(screen.getByText('1 of 2 round(s) recorded')).toBeTruthy();

    rerender(
      <EnvironmentBlock
        roundCount={4}
        value={[{ roundIndex: 1, temperatureC: 20 }, { roundIndex: 2, temperatureC: 21 }]}
        roundSettings={SETTINGS}
        requiredRounds={[1, 2]}
      />,
    );
    expect(screen.queryByText(/round\(s\) recorded/)).toBeNull();
  });

  it('read-only still disables every input', () => {
    render(
      <EnvironmentBlock
        roundCount={4}
        value={[{ roundIndex: 1, temperatureC: 20 }]}
        roundSettings={SETTINGS}
        requiredRounds={[1, 2]}
        isReadOnly
      />,
    );
    const inputs = screen.getAllByRole('spinbutton') as HTMLInputElement[];
    expect(inputs).toHaveLength(4);
    inputs.forEach((input) => expect(input.disabled).toBe(true));
    expect(inputOf('Run 1 start').value).toBe('20');
  });
});
