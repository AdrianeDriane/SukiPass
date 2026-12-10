"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type DragEvent, type FormEvent } from "react";
import { Card, type CardGoal } from "@/components/card";
import { OwnerLoading, OwnerShell } from "@/components/owner-shell";
import { FieldError, ProgramReview, type FieldErrors } from "@/components/program-review";
import { ApiError, api, assetUrl, uploadLogo } from "@/lib/api";
import { ownerSession } from "@/lib/owner-session";
import type { OwnerBusiness, Preset, Program } from "@/lib/types";
import { useOwnerBusiness } from "@/lib/use-owner-business";

const STEPS = ["Name and logo", "Color", "Type", "Program", "Done"];
const [BRAND, COLOR, TYPE, REVIEW, DONE] = [0, 1, 2, 3, 4];

const SWATCHES = [
  { hex: "#1F5FA8", name: "Blue" },
  { hex: "#6B4226", name: "Coffee" },
  { hex: "#C8323C", name: "Red" },
  { hex: "#E2582B", name: "Orange" },
  { hex: "#F2C14E", name: "Mustard" },
  { hex: "#2F6B4F", name: "Pandan" },
  { hex: "#14857A", name: "Teal" },
  { hex: "#A68BD8", name: "Taro" },
  { hex: "#E86A92", name: "Pink" },
  { hex: "#232326", name: "Charcoal" },
];

export default function Onboarding() {
  const { business, error } = useOwnerBusiness("onboarding");
  if (!business) return <OwnerLoading error={error} />;
  return (
    <OwnerShell who={business.email}>
      <Wizard />
    </OwnerShell>
  );
}

/**
 * Onboarding: name and logo → color → type → Program review → done. Nothing is saved until the
 * review's Finish, which sends everything to POST /business/onboarding in one go.
 */
function Wizard() {
  const router = useRouter();
  const [step, setStep] = useState(BRAND);
  const [name, setName] = useState("");
  const [logo, setLogo] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [color, setColor] = useState(SWATCHES[0]!.hex);
  const [presets, setPresets] = useState<Preset[] | null>(null);
  const [presetId, setPresetId] = useState<string | null>(null);
  const [program, setProgram] = useState<Program | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState<OwnerBusiness | null>(null);

  // Each step starts at the top, even when the last one ended on a long, scrolled Program review.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  useEffect(() => {
    api<Preset[]>("/presets", { token: ownerSession.get() })
      .then(setPresets)
      .catch((err) => setErrors({ presets: err instanceof Error ? err.message : "Couldn't load the shop types" }));
  }, []);

  function pickType(preset: Preset) {
    // Picking the same type again keeps the edits; another type starts from its preset.
    if (preset.id !== presetId) {
      setPresetId(preset.id);
      setProgram(structuredClone(preset.program));
    }
    setErrors({});
    setStep(REVIEW);
  }

  async function finish() {
    setSaving(true);
    setErrors({});
    try {
      const business = await api<OwnerBusiness>("/business/onboarding", {
        token: ownerSession.get(),
        body: { name, logo, color, program },
      });
      setSaved(business);
      setStep(DONE);
    } catch (err) {
      if (err instanceof ApiError && err.status === 409) {
        router.replace("/join-qr"); // Already onboarded, in another tab.
        return;
      }
      const found: FieldErrors =
        err instanceof ApiError && err.issues.length > 0
          ? Object.fromEntries(err.issues.toReversed().map((i) => [i.path, i.message]))
          : { "": err instanceof Error ? err.message : "Something went wrong" };
      setErrors(found);
      if (found.name || found.logo) setStep(BRAND);
      else if (found.color) setStep(COLOR);
    } finally {
      setSaving(false);
    }
  }

  const preview = (
    <Card
      business={{ name: name.trim() || "Your shop", logo, color, shopType: program?.shopType }}
      goals={
        program
          ? program.stampGoals.map((g): CardGoal => ({ id: g.id, name: g.name || "Stamp goal", count: 3, fill: g.fill }))
          : [{ id: "sample", name: "Stamps", count: 3, fill: 10 }]
      }
      points={program?.pointsOn ? 12 : null}
    />
  );

  if (step === DONE && saved) {
    return (
      <div className="flex flex-col gap-8">
        <Progress step={DONE} />
        {/* The Card beside the text, so Show your Join QR is on screen without scrolling. */}
        <div className="grid items-center gap-10 md:grid-cols-[340px_1fr]">
          {preview}
          <div className="flex flex-col gap-6">
            <div>
              <h1 className="font-display text-4xl font-bold">{saved.name} is ready.</h1>
              <p className="mt-2 text-lg font-semibold text-muted">
                Put up your Join QR, and your Members can add your Card.
              </p>
            </div>
            <div className="flex flex-col gap-3 sm:max-w-sm">
              <Link href="/join-qr" className="btn btn-mango">
                Show your Join QR
              </Link>
              <Link href="/counter" className="btn btn-white">
                Open Counter mode
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      <Progress step={step} />
      <div className="grid items-start gap-10 md:grid-cols-[1fr_340px]">
        <div className="min-w-0">
          {step === BRAND && (
            <BrandStep
              name={name}
              onName={setName}
              logo={logo}
              onLogo={setLogo}
              uploading={uploading}
              onUploading={setUploading}
              errors={errors}
              onNext={() => setStep(COLOR)}
            />
          )}

          {step === COLOR && (
            <div className="flex flex-col gap-6">
              <StepTitle title="Pick your color" hint="It fills your whole Card. Text and Stamps switch to ink or white to stay readable." />
              <div role="radiogroup" aria-label="Card color" className="flex flex-wrap gap-3">
                {SWATCHES.map((s) => (
                  <button
                    key={s.hex}
                    type="button"
                    role="radio"
                    aria-checked={color === s.hex}
                    aria-label={s.name}
                    title={s.name}
                    onClick={() => setColor(s.hex)}
                    className={`size-14 rounded-full border-[2.5px] border-ink ${
                      color === s.hex ? "shadow-sticker ring-4 ring-ink ring-offset-2 ring-offset-paper" : ""
                    }`}
                    style={{ background: s.hex }}
                  />
                ))}
              </div>
              <label className="flex items-center gap-3 font-bold">
                <input
                  type="color"
                  value={color.toLowerCase()}
                  onChange={(e) => setColor(e.target.value.toUpperCase())}
                  className="h-12 w-16 cursor-pointer rounded-button border-[2.5px] border-ink bg-surface p-1"
                />
                Your own color <span className="font-display text-muted">{color}</span>
              </label>
              <FieldError message={errors.color} />
              <StepButtons onBack={() => setStep(BRAND)} onNext={() => setStep(TYPE)} />
            </div>
          )}

          {step === TYPE && (
            <div className="flex flex-col gap-6">
              <StepTitle title="What kind of shop is it?" hint="You get a ready-made Program for it, and can change it next." />
              {presets ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  {presets.map((preset) => (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => pickType(preset)}
                      className={`sticker flex flex-col gap-1.5 bg-surface p-5 text-left active:translate-y-[3px] active:shadow-none ${
                        preset.id === presetId ? "ring-4 ring-ink ring-offset-2 ring-offset-paper" : ""
                      }`}
                    >
                      <b className="font-display text-2xl font-bold">{preset.program.shopType}</b>
                      {presetSummary(preset.program).map((line) => (
                        <span key={line} className="font-semibold text-muted">
                          {line}
                        </span>
                      ))}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="font-bold text-muted">{errors.presets ?? "Loading…"}</p>
              )}
              <StepButtons onBack={() => setStep(COLOR)} />
            </div>
          )}

          {step === REVIEW && program && (
            <div className="flex flex-col gap-8">
              <StepTitle
                title={`Your ${program.shopType} Program`}
                hint="Change anything that doesn't fit your shop. It's fixed once you finish, so your Members' Cards never change rules."
              />
              <ProgramReview
                program={program}
                onChange={(next) => {
                  setProgram(next);
                  setErrors({}); // Edits can move rows, so old refusals would point at the wrong field.
                }}
                errors={errors}
              />
              <FieldError message={errors.program ?? errors[""]} />
              <StepButtons
                onBack={() => setStep(TYPE)}
                onNext={finish}
                next={saving ? "Saving…" : "Finish"}
                disabled={saving}
              />
            </div>
          )}
        </div>

        <aside className="flex flex-col gap-3 md:sticky md:top-6">
          <span className="text-sm font-bold tracking-wide text-muted uppercase">Your Card</span>
          {preview}
        </aside>
      </div>
    </div>
  );
}

function BrandStep(props: {
  name: string;
  onName: (name: string) => void;
  logo: string | null;
  onLogo: (logo: string) => void;
  uploading: boolean;
  onUploading: (busy: boolean) => void;
  errors: FieldErrors;
  onNext: () => void;
}) {
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);

  async function upload(file: File | undefined) {
    if (!file) return;
    props.onUploading(true);
    setUploadError(null);
    try {
      props.onLogo(await uploadLogo(file, ownerSession.get()));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : "Couldn't upload that logo");
    } finally {
      props.onUploading(false);
    }
  }

  function drop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    void upload(e.dataTransfer.files[0]);
  }

  function next(e: FormEvent) {
    e.preventDefault();
    if (props.name.trim()) props.onNext();
  }

  return (
    <form onSubmit={next} className="flex flex-col gap-6">
      <StepTitle title="Set up your Card" hint="Start with your shop's name and logo." />
      <label className="flex flex-col gap-1.5 font-bold">
        Business name
        <input
          className="field"
          autoFocus
          required
          maxLength={40}
          placeholder="Kapé Tayo"
          aria-invalid={!!props.errors.name}
          value={props.name}
          onChange={(e) => props.onName(e.target.value)}
        />
        <FieldError message={props.errors.name} />
      </label>

      <div className="flex flex-col gap-1.5 font-bold">
        Logo
        <label
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={drop}
          className={`flex cursor-pointer items-center gap-4 rounded-card border-[2.5px] border-dashed border-ink p-4 ${
            dragging ? "bg-accent/20" : "bg-surface"
          }`}
        >
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml"
            className="sr-only"
            onChange={(e) => {
              void upload(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-full border-[2.5px] border-ink bg-paper text-2xl">
            {props.logo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={assetUrl(props.logo)} alt="Your logo" className="size-full object-contain" />
            ) : (
              "+"
            )}
          </span>
          <span className="flex flex-col">
            <span className="font-display text-lg font-semibold">
              {props.uploading ? "Uploading…" : props.logo ? "Change your logo" : "Upload your logo"}
            </span>
            <span className="text-sm font-semibold text-muted">Drop it here or click. PNG, JPG, SVG, WebP or GIF, up to 2 MB.</span>
          </span>
        </label>
        <FieldError message={uploadError ?? props.errors.logo} />
      </div>

      <div className="flex justify-end">
        <button type="submit" className="btn btn-mango w-auto px-8" disabled={!props.name.trim() || props.uploading}>
          Continue
        </button>
      </div>
    </form>
  );
}

/** A one-glance summary of a preset for the type picker: a line per Stamp goal, then Points. */
function presetSummary(program: Program): string[] {
  return [
    ...(program.stampGoals.length > 0
      ? program.stampGoals.map((g) => `${g.name}: ${g.fill} Stamps → ${g.reward}`)
      : ["No Stamp goals"]),
    program.pointsOn ? `Points → ${program.pointsRewards.map((r) => r.name).join(", ")}` : "No Points",
  ];
}

function Progress({ step }: { step: number }) {
  return (
    <ol className="flex flex-wrap items-center gap-x-2 gap-y-2 text-sm font-bold">
      {STEPS.map((label, i) => (
        <li key={label} className="flex items-center gap-2">
          <span
            aria-current={i === step ? "step" : undefined}
            className={`flex items-center gap-1.5 rounded-full border-2 px-3 py-1 ${
              i === step ? "border-ink bg-ink text-paper" : i < step ? "border-ink bg-surface" : "border-line text-muted"
            }`}
          >
            <span className="font-display">{i + 1}</span>
            {label}
          </span>
          {i < STEPS.length - 1 && <span className="h-0.5 w-4 bg-line" aria-hidden />}
        </li>
      ))}
    </ol>
  );
}

function StepTitle({ title, hint }: { title: string; hint: string }) {
  return (
    <div>
      <h1 className="font-display text-4xl font-bold">{title}</h1>
      <p className="mt-2 text-lg font-semibold text-muted">{hint}</p>
    </div>
  );
}

function StepButtons(props: { onBack: () => void; onNext?: () => void; next?: string; disabled?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <button type="button" onClick={props.onBack} className="font-display text-lg font-semibold underline underline-offset-4">
        Back
      </button>
      {props.onNext && (
        <button type="button" onClick={props.onNext} disabled={props.disabled} className="btn btn-mango w-auto px-8">
          {props.next ?? "Continue"}
        </button>
      )}
    </div>
  );
}
