export default function PlaceholderTab({ title, description, phase }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/50 p-6 text-center">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
        {phase}
      </p>
      <h2 className="mt-1 text-base font-bold text-white">{title}</h2>
      <p className="mt-1.5 text-xs text-slate-400">{description}</p>
    </div>
  );
}
