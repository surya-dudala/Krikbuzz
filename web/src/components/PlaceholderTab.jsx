export default function PlaceholderTab({ title, description, phase }) {
  return (
    <div className="rounded-xl border border-dashed border-kb-border-strong bg-kb-surface p-6 text-center">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-kb-accent-text">
        {phase}
      </p>
      <h2 className="mt-1 text-base font-bold text-kb-text">{title}</h2>
      <p className="mt-1.5 text-xs text-kb-secondary">{description}</p>
    </div>
  );
}
