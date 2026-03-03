interface StatsCardProps {
  label: string;
  value: string | number;
  sub?: string;
  accent?: boolean;
  dim?: boolean;
}

export default function StatsCard({ label, value, sub, accent, dim }: StatsCardProps) {
  return (
    <div
      className={`stat rounded-2xl border ${
        accent
          ? 'border-primary/40 bg-primary/10'
          : dim
          ? 'border-base-content/10 bg-base-200/50'
          : 'border-base-content/10 bg-base-200'
      }`}
    >
      <div className="stat-title text-xs uppercase tracking-widest opacity-60">{label}</div>
      <div className={`stat-value text-2xl font-bold ${accent ? 'text-primary' : ''}`}>
        {value}
      </div>
      {sub && <div className="stat-desc opacity-50">{sub}</div>}
    </div>
  );
}
