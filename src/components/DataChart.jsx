/**
 * Honest, tabular horizontal bar visualization derived strictly from stored counts.
 * Renders an explicit unavailable state when data is null or empty.
 */
export default function DataChart({
  title,
  subtitle,
  items,
  unit = 'candidates',
  unavailableMessage = 'Unavailable in publicly documented sources for this cohort.',
}) {
  if (!items || !Array.isArray(items) || items.length === 0) {
    return (
      <div className="bg-white border border-[#DCEAE5] rounded-xl p-5">
        <h3 className="font-display text-sm font-semibold text-[#1D2B27]">{title}</h3>
        {subtitle && <p className="text-xs text-[#53645F] mt-0.5">{subtitle}</p>}
        <p className="mt-4 text-xs text-[#53645F] bg-[#F7FAF9] border border-[#E6F0EC] rounded-lg px-3.5 py-3">
          {unavailableMessage}
        </p>
      </div>
    );
  }

  const maxCount = Math.max(...items.map((item) => Number(item.count || item.documentedSelected || 0)), 1);

  return (
    <div className="bg-white border border-[#DCEAE5] rounded-xl p-5">
      <div className="mb-4">
        <h3 className="font-display text-sm font-semibold text-[#1D2B27]">{title}</h3>
        {subtitle && <p className="text-xs text-[#53645F] mt-0.5">{subtitle}</p>}
      </div>

      <div className="space-y-3">
        {items.map((item) => {
          const val = Number(item.count ?? item.documentedSelected ?? 0);
          const label = item.label || item.period;
          const widthPct = Math.max(4, Math.round((val / maxCount) * 100));
          return (
            <div key={label} className="space-y-1">
              <div className="flex items-center justify-between gap-3 text-xs">
                <span className="text-[#1D2B27] font-medium truncate">{label}</span>
                <span className="font-mono tabular-nums text-[#53645F] shrink-0">
                  {val} {unit}
                </span>
              </div>
              <div className="h-2.5 w-full bg-[#E8F7F3] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#35B6A4] rounded-full transition-all duration-300"
                  style={{ width: `${widthPct}%` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
