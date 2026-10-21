/** @vitest-environment jsdom */
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { EnvironmentBlock } from '../EnvironmentBlock';
import type { RoundEnvironment } from '../../../../types';

afterEach(() => {
  cleanup();
});

describe('EnvironmentBlock', () => {
  it('renders two bands, Before and After, each with ceil(roundCount / 2) round columns', () => {
    const { container } = render(<EnvironmentBlock roundCount={3} value={[]} />);
    const bands = container.querySelectorAll('tbody');
    expect(bands).toHaveLength(2); // Phase 53: Before + After
    bands.forEach((band) => {
      const [headerRow, inputRow] = Array.from(band.querySelectorAll(':scope > tr'));
      expect(headerRow.children).toHaveLength(3); // band label + 2 round columns
      expect(inputRow.children).toHaveLength(2); // the band label spans both rows
    });
  });

  it('labels the two bands Before (°C) / After (°C)', () => {
    const { container } = render(<EnvironmentBlock roundCount={2} value={[]} />);
    const labels = container.querySelectorAll('th[scope="rowgroup"]');
    expect(Array.from(labels).map((l) => l.textContent)).toEqual(['Before (°C)', 'After (°C)']);
    expect(container.textContent).not.toContain('%RH'); // Phase 49E: no %RH row
  });

  it('typing in a temperature cell calls onChange with the right roundIndex', () => {
    const initial: RoundEnvironment[] = [{ roundIndex: 2, temperatureC: 20, relativeHumidity: 48 }];
    const onChange = vi.fn();
    render(<EnvironmentBlock roundCount={2} value={initial} onChange={onChange} />);

    const tempInput = screen.getByLabelText('Round 2 temperature');
    fireEvent.change(tempInput, { target: { value: '25.5' } });

    expect(onChange).toHaveBeenCalledWith([{ roundIndex: 2, temperatureC: 25.5 }]); // Phase 49E: RH never written
  });

  it('typing in a relative humidity cell calls onChange with the right roundIndex', () => {
    const initial: RoundEnvironment[] = [{ roundIndex: 1, temperatureC: 21, relativeHumidity: 50 }];
    const onChange = vi.fn();
    render(<EnvironmentBlock roundCount={1} value={initial} onChange={onChange} />);

    // Phase 49E: there is no relative humidity cell any more.
    expect(screen.queryByLabelText('Round 1 relative humidity')).toBeNull();
    expect(onChange).not.toHaveBeenCalled();
  });

  it('isReadOnly disables every input', () => {
    render(<EnvironmentBlock roundCount={3} value={[]} isReadOnly />);
    const inputs = screen.getAllByRole('spinbutton') as HTMLInputElement[];
    expect(inputs).toHaveLength(3); // Phase 49E: 3 rounds x temperature only
    inputs.forEach((input) => expect(input.disabled).toBe(true));
  });

  it('roundCount 0 renders nothing', () => {
    const { container } = render(<EnvironmentBlock roundCount={0} value={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it('roundCount 10 still renders all 10 rounds, five pairs across', () => {
    const { container } = render(<EnvironmentBlock roundCount={10} value={[]} />);
    const bands = container.querySelectorAll('tbody');
    expect(bands).toHaveLength(2);
    bands.forEach((band) => {
      const [headerRow, inputRow] = Array.from(band.querySelectorAll(':scope > tr'));
      expect(headerRow.children).toHaveLength(6); // band label + 5 rounds
      expect(inputRow.children).toHaveLength(5);
    });
    expect(screen.getAllByRole('spinbutton')).toHaveLength(10); // Phase 49E: 10 rounds x temperature only
  });

  it('roundCount 1 renders a single round column, its After cell empty', () => {
    const { container } = render(<EnvironmentBlock roundCount={1} value={[]} />);
    const [before, after] = Array.from(container.querySelectorAll('tbody'));
    expect(before.querySelectorAll('th[scope="col"]')).toHaveLength(1);
    expect(before.querySelectorAll('input')).toHaveLength(1);
    expect(after.querySelectorAll('th[scope="col"]')).toHaveLength(0);
    expect(after.querySelectorAll('input')).toHaveLength(0);
    const [afterHeaderRow, afterInputRow] = Array.from(after.querySelectorAll(':scope > tr'));
    expect(afterHeaderRow.children).toHaveLength(2); // band label + one empty cell
    expect(afterInputRow.children).toHaveLength(1);
    expect(afterInputRow.textContent).toBe('');
  });
});
