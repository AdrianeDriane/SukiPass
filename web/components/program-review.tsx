"use client";

import type { ReactNode } from "react";
import type { PointsReward, Program, ProgramItem, StampGoal } from "@/lib/types";

/** The API's refusals, by field path such as "program.items.0.price". */
export type FieldErrors = Record<string, string>;

const FILLS = [6, 8, 10, 12];
const MAX_GOALS = 3;
const MAX_POINTS_REWARDS = 3;

const newId = (kind: string) => `${kind}-${Math.random().toString(36).slice(2, 8)}`;

type Props = { program: Program; onChange: (program: Program) => void; errors: FieldErrors };

/**
 * Onboarding's Program review: the preset, ready to edit before it's saved. Items with their ₱ price
 * and Point value, Stamp goals, Points on or off, and Points Rewards. The API checks the rules when
 * it's saved; each refusal shows next to its field.
 */
export function ProgramReview({ program, onChange, errors }: Props) {
  const set = (patch: Partial<Program>) => onChange({ ...program, ...patch });
  const patchAt = <T,>(list: T[], i: number, patch: Partial<T>) => list.map((x, j) => (j === i ? { ...x, ...patch } : x));

  const setItem = (i: number, patch: Partial<ProgramItem>) => set({ items: patchAt(program.items, i, patch) });
  const removeItem = (i: number) => {
    const gone = program.items[i]!.id;
    set({
      items: program.items.filter((_, j) => j !== i),
      stampGoals: program.stampGoals.map((g) => ({ ...g, itemIds: g.itemIds.filter((id) => id !== gone) })),
    });
  };

  const setGoal = (i: number, patch: Partial<StampGoal>) => set({ stampGoals: patchAt(program.stampGoals, i, patch) });
  const toggleGoalItem = (i: number, itemId: string) => {
    const ids = program.stampGoals[i]!.itemIds;
    setGoal(i, { itemIds: ids.includes(itemId) ? ids.filter((id) => id !== itemId) : [...ids, itemId] });
  };

  const setReward = (i: number, patch: Partial<PointsReward>) =>
    set({ pointsRewards: patchAt(program.pointsRewards, i, patch) });

  return (
    <div className="flex flex-col gap-10">
      <Section title="Items" hint="What you sell. The ₱ price shows on your Business page Menu.">
        <div
          className={`grid items-center gap-x-3 gap-y-2 ${
            program.pointsOn ? "grid-cols-[1fr_110px_100px_40px]" : "grid-cols-[1fr_110px_40px]"
          }`}
        >
          <ColumnLabel>Item</ColumnLabel>
          <ColumnLabel>₱ Price</ColumnLabel>
          {program.pointsOn && <ColumnLabel>Points</ColumnLabel>}
          <span />
          {program.items.map((item, i) => {
            const path = `program.items.${i}`;
            const rowErrors = [errors[`${path}.name`], errors[`${path}.price`], errors[`${path}.points`], errors[`${path}.id`]];
            return (
              <Row key={item.id} errors={rowErrors}>
                <input
                  className="field-sm"
                  aria-label="Item name"
                  aria-invalid={!!errors[`${path}.name`]}
                  placeholder="Iced Latte"
                  value={item.name}
                  onChange={(e) => setItem(i, { name: e.target.value })}
                />
                <NumberInput
                  label={`${item.name || "Item"} price in pesos`}
                  invalid={!!errors[`${path}.price`]}
                  value={Number.isNaN(item.price) ? null : item.price}
                  onChange={(price) => setItem(i, { price: price ?? NaN })}
                />
                {program.pointsOn && (
                  <NumberInput
                    label={`${item.name || "Item"} Point value`}
                    placeholder="none"
                    invalid={!!errors[`${path}.points`]}
                    value={item.points}
                    onChange={(points) => setItem(i, { points })}
                  />
                )}
                <RemoveButton label={`Remove ${item.name || "this Item"}`} onClick={() => removeItem(i)} />
              </Row>
            );
          })}
        </div>
        <AddButton onClick={() => set({ items: [...program.items, { id: newId("item"), name: "", price: NaN, points: null }] })}>
          Add Item
        </AddButton>
      </Section>

      <Section
        title="Stamp goals"
        hint={`Each one fills a row of Stamps on the Card and unlocks its Reward. Up to ${MAX_GOALS}.`}
        error={errors["program.stampGoals"]}
      >
        <div className="flex flex-col gap-4">
          {program.stampGoals.map((goal, i) => {
            const path = `program.stampGoals.${i}`;
            return (
              <div key={goal.id} className="flex flex-col gap-4 rounded-card border-[2.5px] border-ink bg-paper p-4">
                <div className="flex items-start gap-3">
                  <label className="flex flex-1 flex-col gap-1 text-sm font-bold">
                    Name
                    <input
                      className="field-sm"
                      aria-invalid={!!errors[`${path}.name`]}
                      placeholder="Balik-Balik"
                      value={goal.name}
                      onChange={(e) => setGoal(i, { name: e.target.value })}
                    />
                    <FieldError message={errors[`${path}.name`]} />
                  </label>
                  <label className="flex flex-1 flex-col gap-1 text-sm font-bold">
                    Reward
                    <input
                      className="field-sm"
                      aria-invalid={!!errors[`${path}.reward`]}
                      placeholder="Free coffee"
                      value={goal.reward}
                      onChange={(e) => setGoal(i, { reward: e.target.value })}
                    />
                    <FieldError message={errors[`${path}.reward`]} />
                  </label>
                  <div className="pt-6">
                    <RemoveButton
                      label={`Remove ${goal.name || "this Stamp goal"}`}
                      onClick={() => set({ stampGoals: program.stampGoals.filter((_, j) => j !== i) })}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold">A Stamp for</span>
                    <Segmented
                      label="What earns a Stamp"
                      options={[
                        { value: "visit", label: "Every Visit" },
                        { value: "items", label: "Chosen Items" },
                      ]}
                      value={goal.earnedBy}
                      onChange={(earnedBy) => setGoal(i, { earnedBy: earnedBy as StampGoal["earnedBy"] })}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold">Full at</span>
                    <Segmented
                      label="How many Stamps fill it"
                      options={FILLS.map((n) => ({ value: String(n), label: String(n) }))}
                      value={String(goal.fill)}
                      onChange={(fill) => setGoal(i, { fill: Number(fill) })}
                    />
                  </div>
                </div>
                <FieldError message={errors[`${path}.fill`]} />

                {goal.earnedBy === "items" && (
                  <div className="flex flex-col gap-2">
                    <span className="text-sm font-bold">One Stamp for each of these Items bought:</span>
                    <div className="flex flex-wrap gap-2">
                      {program.items.map((item) => {
                        const on = goal.itemIds.includes(item.id);
                        return (
                          <button
                            key={item.id}
                            type="button"
                            aria-pressed={on}
                            onClick={() => toggleGoalItem(i, item.id)}
                            className={`rounded-full border-[2.5px] border-ink px-3 py-1 text-sm font-bold ${
                              on ? "bg-ink text-paper" : "bg-surface"
                            }`}
                          >
                            {item.name || "Unnamed Item"}
                          </button>
                        );
                      })}
                    </div>
                    <FieldError message={errors[`${path}.itemIds`]} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {program.stampGoals.length < MAX_GOALS && (
          <AddButton
            onClick={() =>
              set({
                stampGoals: [
                  ...program.stampGoals,
                  { id: newId("goal"), name: "", earnedBy: "visit", itemIds: [], fill: 10, reward: "" },
                ],
              })
            }
          >
            Add Stamp goal
          </AddButton>
        )}
      </Section>

      <Section
        title="Points"
        hint="Members earn each Item's Point value, then spend Points on Rewards."
        aside={
          <button
            type="button"
            role="switch"
            aria-checked={program.pointsOn}
            aria-label="Points"
            onClick={() => set({ pointsOn: !program.pointsOn })}
            className={`relative h-9 w-16 shrink-0 rounded-full border-[2.5px] border-ink transition-colors ${
              program.pointsOn ? "bg-ink" : "bg-line"
            }`}
          >
            <span
              className={`absolute top-1/2 size-6 -translate-y-1/2 rounded-full border-2 border-ink bg-surface transition-[left] ${
                program.pointsOn ? "left-[30px]" : "left-1"
              }`}
            />
          </button>
        }
      >
        {program.pointsOn ? (
          <>
            <h3 className="font-display text-xl font-semibold">Points Rewards</h3>
            <FieldError message={errors["program.pointsRewards"]} />
            <div className="grid grid-cols-[1fr_130px_40px] items-center gap-x-3 gap-y-2">
              <ColumnLabel>Reward</ColumnLabel>
              <ColumnLabel>Price in Points</ColumnLabel>
              <span />
              {program.pointsRewards.map((reward, i) => {
                const path = `program.pointsRewards.${i}`;
                return (
                  <Row key={reward.id} errors={[errors[`${path}.name`], errors[`${path}.price`], errors[`${path}.id`]]}>
                    <input
                      className="field-sm"
                      aria-label="Reward name"
                      aria-invalid={!!errors[`${path}.name`]}
                      placeholder="Free ensaymada"
                      value={reward.name}
                      onChange={(e) => setReward(i, { name: e.target.value })}
                    />
                    <NumberInput
                      label={`${reward.name || "Reward"} price in Points`}
                      suffix="pts"
                      invalid={!!errors[`${path}.price`]}
                      value={Number.isNaN(reward.price) ? null : reward.price}
                      onChange={(price) => setReward(i, { price: price ?? NaN })}
                    />
                    <RemoveButton
                      label={`Remove ${reward.name || "this Reward"}`}
                      onClick={() => set({ pointsRewards: program.pointsRewards.filter((_, j) => j !== i) })}
                    />
                  </Row>
                );
              })}
            </div>
            {program.pointsRewards.length < MAX_POINTS_REWARDS && (
              <AddButton
                onClick={() =>
                  set({ pointsRewards: [...program.pointsRewards, { id: newId("reward"), name: "", price: NaN }] })
                }
              >
                Add Points Reward
              </AddButton>
            )}
          </>
        ) : (
          <p className="font-semibold text-muted">Points are off. Members collect Stamps only.</p>
        )}
      </Section>
    </div>
  );
}

function Section(props: { title: string; hint: string; error?: string; aside?: ReactNode; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <div className="flex items-center gap-4">
        <div className="flex-1">
          <h2 className="font-display text-2xl font-bold">{props.title}</h2>
          <p className="font-semibold text-muted">{props.hint}</p>
        </div>
        {props.aside}
      </div>
      <FieldError message={props.error} />
      {props.children}
    </section>
  );
}

/** One row of a grid table, with its fields' errors on a full-width line under it. */
function Row({ errors, children }: { errors: (string | undefined)[]; children: ReactNode }) {
  const shown = errors.filter(Boolean);
  return (
    <>
      {children}
      {shown.length > 0 && (
        <p role="alert" className="col-span-full -mt-1 text-sm font-bold text-error">
          {shown.join(" · ")}
        </p>
      )}
    </>
  );
}

function ColumnLabel({ children }: { children: ReactNode }) {
  return <span className="text-sm font-bold text-muted">{children}</span>;
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <span role="alert" className="text-sm font-bold text-error">
      {message}
    </span>
  );
}

function NumberInput(props: {
  label: string;
  value: number | null;
  onChange: (value: number | null) => void;
  invalid?: boolean;
  placeholder?: string;
  suffix?: string;
}) {
  return (
    <span className="relative">
      <input
        className="field-sm pr-10"
        type="number"
        inputMode="numeric"
        min={0}
        step={1}
        aria-label={props.label}
        aria-invalid={props.invalid}
        placeholder={props.placeholder}
        value={props.value ?? ""}
        onChange={(e) => props.onChange(e.target.value === "" ? null : e.target.valueAsNumber)}
      />
      {props.suffix && (
        <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-sm font-bold text-muted">
          {props.suffix}
        </span>
      )}
    </span>
  );
}

function Segmented(props: {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div role="radiogroup" aria-label={props.label} className="flex overflow-hidden rounded-button border-[2.5px] border-ink">
      {props.options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={props.value === o.value}
          onClick={() => props.onChange(o.value)}
          className={`border-ink px-3 py-1.5 text-sm font-bold not-first:border-l-[2.5px] ${
            props.value === o.value ? "bg-ink text-paper" : "bg-surface"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function AddButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="self-start rounded-button border-[2.5px] border-dashed border-ink px-4 py-2 font-display text-base font-semibold hover:bg-surface"
    >
      + {children}
    </button>
  );
}

function RemoveButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="grid size-10 place-items-center rounded-button border-[2.5px] border-transparent text-xl font-bold text-muted hover:border-ink hover:text-ink"
    >
      ×
    </button>
  );
}
