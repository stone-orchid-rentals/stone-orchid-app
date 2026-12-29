const STEPS = ["Proposal", "Contract", "Payment", "Event day"] as const;

export type JourneyStep = (typeof STEPS)[number];

/** Small progress stepper shown on client-facing pages so clients always know where they stand. */
export function ClientJourney({ current }: { current: JourneyStep }) {
  const currentIndex = STEPS.indexOf(current);

  return (
    <div className="mx-auto flex max-w-sm items-center justify-between">
      {STEPS.map((step, i) => (
        <div key={step} className="flex flex-1 items-center last:flex-none">
          <div className="flex flex-col items-center gap-1.5">
            <div
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                i < currentIndex
                  ? "bg-brand-gold text-white"
                  : i === currentIndex
                    ? "bg-brand-plum text-white"
                    : "bg-brand-blush text-brand-plum/40"
              }`}
            >
              {i < currentIndex ? "✓" : i + 1}
            </div>
            <span
              className={`text-[11px] font-medium ${
                i <= currentIndex ? "text-brand-plum" : "text-brand-plum/40"
              }`}
            >
              {step}
            </span>
          </div>
          {i < STEPS.length - 1 && (
            <div className={`mx-1.5 mb-4 h-0.5 flex-1 ${i < currentIndex ? "bg-brand-gold" : "bg-brand-blush"}`} />
          )}
        </div>
      ))}
    </div>
  );
}
