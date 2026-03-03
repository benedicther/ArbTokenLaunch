'use client';

import { useEffect } from 'react';
import { formatUnits } from 'viem';
import { TOKEN_DECIMALS } from '@/config/contract';
import { type useTokenLaunch } from '@/hooks/useTokenLaunch';

type TokenState = ReturnType<typeof useTokenLaunch>;

export default function ClaimPanel({ token }: { token: TokenState }) {
  const fmt = (n: bigint) => Number(formatUnits(n, TOKEN_DECIMALS)).toLocaleString();

  // Refresh data after successful transactions
  useEffect(() => {
    if (token.claimSuccess || token.releaseSuccess) {
      token.refetch();
    }
  }, [token.claimSuccess, token.releaseSuccess]);

  if (!token.isConnected) {
    return (
      <div className="alert alert-info rounded-2xl">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="stroke-current shrink-0 w-5 h-5">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        <span className="text-sm">Connect your wallet to claim tokens or manage vesting.</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">

      {/* ── Public Claim ──────────────────────────────────────────────── */}
      <div className="card bg-base-200 border border-base-content/10 rounded-2xl p-6">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h3 className="font-bold text-lg">Public Claim</h3>
            <p className="text-sm opacity-50 mt-0.5">
              {fmt(token.publicRemaining)} tokens remaining · 1 per address
            </p>
          </div>

          {token.hasClaimed ? (
            <div className="badge badge-success badge-lg gap-2 py-3 px-4">
              ✓ Claimed
            </div>
          ) : token.publicRemaining === BigInt(0) ? (
            <div className="badge badge-error badge-lg py-3 px-4">Pool empty</div>
          ) : (
            <button
              className="btn btn-primary"
              onClick={token.handleClaim}
              disabled={token.isClaimPending}
            >
              {token.isClaimPending && <span className="loading loading-spinner loading-sm" />}
              {token.isClaimPending ? 'Claiming...' : 'Claim 1 Token'}
            </button>
          )}
        </div>

        {token.claimSuccess && (
          <div className="alert alert-success mt-4 rounded-xl py-2 text-sm">
            Token claimed! Your balance has been updated.
          </div>
        )}
      </div>

      {/* ── Vesting Release (owner-only) ───────────────────────────────── */}
      {token.isOwner && (
        <div className="card bg-base-200 border border-primary/20 rounded-2xl p-6">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h3 className="font-bold text-lg">Vesting Release</h3>
              <p className="text-sm opacity-50 mt-0.5">
                {fmt(token.locked)} tokens still locked ·{' '}
                {token.monthsVested.toString()} months vested ·{' '}
                10 tokens unlock per month
              </p>
            </div>

            <button
              className="btn btn-outline btn-primary"
              onClick={token.handleRelease}
              disabled={token.isReleasePending || !token.canRelease}
            >
              {token.isReleasePending && <span className="loading loading-spinner loading-sm" />}
              {token.isReleasePending
                ? 'Releasing...'
                : !token.canRelease
                ? 'Nothing to release'
                : 'Release Vested Tokens'}
            </button>
          </div>

          {/* Vesting progress bar */}
          <div className="mt-4">
            <div className="flex justify-between text-xs opacity-40 mb-1">
              <span>Vesting progress</span>
              <span>{token.monthsVested.toString()} / 15 months</span>
            </div>
            <progress
              className="progress progress-primary w-full"
              value={Number(token.monthsVested)}
              max={15}
            />
          </div>

          {token.releaseSuccess && (
            <div className="alert alert-success mt-4 rounded-xl py-2 text-sm">
              Vested tokens released to your wallet!
            </div>
          )}
        </div>
      )}
    </div>
  );
}
