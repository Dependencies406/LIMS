/**
 * EnvironmentBlock.tsx
 *
 * Built-in, non-deletable environment section (Task 2): exactly
 * `roundCount` rounds, always all present — there is no add/remove control,
 * unlike the recording grid's data rows.
 *
 * Phase 49E: temperature only (no %RH row). Each round's header is its label
 * (or "Round n") with "R{n}" under it. A round that is not required (its
 * "needed only when ticked" box is unticked) is grey and disabled and never
 * emitted. `commitRecord` refuses a record missing a required round, using
 * the same `requiredRoundIndexes` helper, so the screen and the gate agree.
 *
 * Layout (Phase 9): transposed to match the lab's existing paper/Excel
 * worksheet — rounds run ACROSS as columns, not down as rows, with a label
 * block to the left of the table (outside it) rather than a header row
 * above it. Rounds run down was a builder default, not a deliberate choice;
 * this transpose is presentation-only — `drafts`/`handleFieldChange` and the
 * data model are unchanged.
 *
 * Phase 53: one row of rounds was too wide for the screen, so the rounds are
 * split into two bands — odd rounds (R1, R3, …) on "Before (°C)", even rounds
 * (R2, R4, …) on "After (°C)" — R1 above R2, R3 above R4, and so on. Each band
 * is its own <tbody>: a row of round headers (label, R{n}) over a row of
 * inputs, the band label spanning both. With an odd round count the last After
 * column is empty. Presentation only — every input still saves to its own
 * roundIndex through `handleTemperatureChange`.
 *
 * Yellow input cells (Task 2) are the lab's convention for "a human must
 * type here" — a third, calmer state alongside ADR-010's awaiting-input
 * (quiet) / invalid-computation (prominent-red) pair on the recording grid.
 */

import React, { useMemo, useState } from 'react';
import {
  buildEnvironmentDrafts,
  buildEnvironmentFromDrafts,
  environmentRoundName,
  isEnvironmentComplete,
  type EnvironmentRoundDraft,
} from '../../../services/recordEnvironment';
import type { EnvironmentRoundSetting, RoundEnvironment } from '../../../types';

export interface EnvironmentBlockProps {
  roundCount: number;
  value: RoundEnvironment[];
  onChange?: (environment: RoundEnvironment[]) => void;
  isReadOnly?: boolean;
  /**
   * Phase 49E: the 1-based rounds this record must fill (`requiredRoundIndexes`).
   * Absent means every round. A round not in the list is shown grey and
   * disabled, and is never emitted. The page remounts this block (a `key`
   * built from this list) when it changes, so the drafts re-seed from `value`.
   */
  requiredRounds?: number[];
  /** Phase 49E: the template's `environmentRounds`, for each round's label. */
  roundSettings?: EnvironmentRoundSetting[];
  /**
   * Phase 49J: the builder's Test Data only. The grey line under each round
   * label shows the formula name, ENV_TEMP_R{n}, instead of R{n}. Off by
   * default, so the record page is unchanged.
   */
  showVariableNames?: boolean;
}

const INPUT_BASE_CLASS =
  'w-20 text-center border-0 rounded px-1 py-1 focus:outline-none focus:ring-2 focus:ring-primary-400 ' +
  'disabled:text-gray-500 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none';

export const EnvironmentBlock: React.FC<EnvironmentBlockProps> = ({
  roundCount,
  value,
  onChange,
  isReadOnly = false,
  requiredRounds,
  roundSettings,
  showVariableNames = false,
}) => {
  const [drafts, setDrafts] = useState<EnvironmentRoundDraft[]>(() => buildEnvironmentDrafts(roundCount, value));
  const required = useMemo(
    () => requiredRounds ?? Array.from({ length: roundCount }, (_, i) => i + 1),
    [requiredRounds, roundCount],
  );
  const complete = useMemo(() => isEnvironmentComplete(value, required), [value, required]);
  const recordedCount = useMemo(
    () => value.filter((round) => required.includes(round.roundIndex)).length,
    [value, required],
  );

  const handleTemperatureChange = (roundIndex: number, text: string) => {
    const next = drafts.map((d) => (d.roundIndex === roundIndex ? { ...d, temperatureC: text } : d));
    setDrafts(next);
    onChange?.(buildEnvironmentFromDrafts(next, required));
  };

  if (roundCount === 0) return null;

  const names = { environmentRounds: roundSettings };

  // Phase 53: odd rounds on Before, even rounds on After, one pair per column.
  // After is padded with null so an odd round count leaves its last cell empty.
  const pairCount = Math.ceil(drafts.length / 2);
  const bands: Array<{ key: string; label: string; rounds: Array<EnvironmentRoundDraft | null> }> = [
    { key: 'before', label: 'Before (°C)', rounds: drafts.filter((d) => d.roundIndex % 2 === 1) },
    { key: 'after', label: 'After (°C)', rounds: drafts.filter((d) => d.roundIndex % 2 === 0) },
  ].map((band) => ({
    ...band,
    rounds: Array.from({ length: pairCount }, (_, i) => band.rounds[i] ?? null),
  }));

  return (
    <div className="flex items-start gap-4">
      {/* Label block — outside the table, matches the worksheet. */}
      <div className="flex-shrink-0 min-w-[150px] pt-1">
        <p className="text-sm font-bold text-gray-900">Environment Condition:</p>
        <p className="text-xs font-medium text-red-600 mt-0.5">(Must filled before record the data)</p>
        {!complete && (
          <p className="text-xs text-amber-700 mt-1">
            {recordedCount} of {required.length} round(s) recorded
          </p>
        )}
      </div>

      {/* Rounds across as columns, in two bands (Phase 53). Scrolls horizontally at high round counts. */}
      <div className="overflow-x-auto">
        <table className="border-collapse text-sm w-auto">
          {bands.map((band) => (
            <tbody key={band.key} data-band={band.key}>
              <tr>
                <th
                  scope="rowgroup"
                  rowSpan={2}
                  className="border border-gray-300 bg-gray-100 font-bold px-3 py-1.5 text-center whitespace-nowrap"
                >
                  {band.label}
                </th>
                {band.rounds.map((draft, i) =>
                  draft ? (
                    <th
                      key={draft.roundIndex}
                      scope="col"
                      className={`border border-gray-300 bg-gray-100 font-bold px-3 py-1.5 text-center whitespace-nowrap ${
                        required.includes(draft.roundIndex) ? '' : 'text-gray-400'
                      }`}
                    >
                      <span className="block">{environmentRoundName(names, draft.roundIndex)}</span>
                      <span className="block text-[10px] font-normal text-gray-400">
                        {showVariableNames ? `ENV_TEMP_R${draft.roundIndex}` : `R${draft.roundIndex}`}
                      </span>
                    </th>
                  ) : (
                    <td key={`empty-${i}`} className="border border-gray-300" />
                  ),
                )}
              </tr>
              <tr>
                {band.rounds.map((draft, i) => {
                  if (!draft) return <td key={`empty-${i}`} className="border border-gray-300" />;
                  const isRequired = required.includes(draft.roundIndex);
                  const inputClassName = `${INPUT_BASE_CLASS} ${
                    isReadOnly || !isRequired ? 'bg-gray-100' : 'bg-yellow-100'
                  }`;
                  return (
                    <td key={draft.roundIndex} className={`border border-gray-300 p-1 ${isRequired ? '' : 'bg-gray-50'}`}>
                      <input
                        type="number"
                        step="any"
                        className={inputClassName}
                        value={isRequired ? draft.temperatureC : ''}
                        placeholder={isRequired ? undefined : '–'}
                        disabled={isReadOnly || !isRequired}
                        onChange={(e) => handleTemperatureChange(draft.roundIndex, e.target.value)}
                        aria-label={`${environmentRoundName(names, draft.roundIndex)} temperature`}
                        title={isRequired ? undefined : 'Not needed: its box is not ticked'}
                      />
                    </td>
                  );
                })}
              </tr>
            </tbody>
          ))}
        </table>
      </div>
    </div>
  );
};

export default EnvironmentBlock;
