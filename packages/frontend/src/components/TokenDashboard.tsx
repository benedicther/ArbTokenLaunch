'use client';

import { formatUnits } from 'viem';
import { TOKEN_DECIMALS } from '@/config/contract';
import { useTokenLaunch } from '@/hooks/useTokenLaunch';
import StatsCard from './StatsCard';
import ClaimPanel from './ClaimPanel';

export default function TokenDashboard() {
  const token = useTokenLaunch();
  const publicPoolUnits = BigInt(300) * (BigInt(10) ** BigInt(TOKEN_DECIMALS));

  const pct = (n: bigint, d: bigint) =>
    d === BigInt(0) ? 0 : Math.round(Number((n * BigInt(100)) / d));
  const fmt = (n: bigint) => Number(formatUnits(n, TOKEN_DECIMALS)).toLocaleString();

  const circulatingPct  = pct(token.circulating, token.maxSupply);
  const lockedPct       = pct(token.locked, token.maxSupply);
  const publicPct       = pct(token.publicRemaining, publicPoolUnits);

  return (
    <div className="w-full max-w-3xl mx-auto space-y-8">

      {/* ── Title ─────────────────────────────────────────────────────── */}
      <div>
        <h1 className="text-3xl font-extrabold tracking-tight">Token Dashboard</h1>
        <p className="mt-1 text-sm opacity-50">
          Arbitrum · Max Supply: 500 · ERC-20 (Stylus)
        </p>
      </div>

      {/* ── Supply Stats ──────────────────────────────────────────────── */}
      <div className="stats stats-vertical sm:stats-horizontal w-full shadow">
        <StatsCard
          label="Total Supply"
          value={fmt(token.maxSupply)}
          sub="Fixed forever"
          accent
        />
        <StatsCard
          label="Circulating"
          value={fmt(token.circulating)}
          sub={`${circulatingPct}% of max supply`}
        />
        <StatsCard
          label="Locked (vesting)"
          value={fmt(token.locked)}
          sub={`${lockedPct}% remaining · ${token.monthsVested.toString()} mo vested`}
          dim
        />
        <StatsCard
          label="Public Remaining"
          value={fmt(token.publicRemaining)}
          sub={`${publicPct}% of 300-token pool left`}
        />
      </div>

      {/* ── Supply Bar ────────────────────────────────────────────────── */}
      <div>
        <div className="flex justify-between text-xs opacity-50 mb-1">
          <span>Distributed</span>
          <span>{circulatingPct}%</span>
        </div>
        <div className="w-full h-3 rounded-full bg-base-300 overflow-hidden">
          <div
            className="h-3 rounded-full bg-primary transition-all duration-500"
            style={{ width: `${circulatingPct}%` }}
          />
        </div>
        <div className="flex gap-4 mt-2 text-xs opacity-40">
          <span>◼ Founder: 50</span>
          <span>◼ Vesting lock: 150</span>
          <span>◼ Public pool: 300</span>
        </div>
      </div>

      {/* ── Your Balance ──────────────────────────────────────────────── */}
      {token.isConnected && (
        <div className="card bg-base-200 border border-base-content/10 rounded-2xl p-6">
          <div className="text-xs uppercase tracking-widest opacity-50 mb-1">Your Balance</div>
          <div className="text-5xl font-black text-primary">
            {fmt(token.userBalance)}
          </div>
          <div className="text-sm opacity-40 mt-1 font-mono truncate">
            {token.address}
          </div>
        </div>
      )}

      {/* ── Actions ───────────────────────────────────────────────────── */}
      <ClaimPanel token={token} />
    </div>
  );
}
