import { ConnectButton } from '@rainbow-me/rainbowkit';
import TokenDashboard from '@/components/TokenDashboard';

export default function Home() {
  return (
    <main className="min-h-screen bg-base-100 text-base-content">
      {/* ── Nav ─────────────────────────────────────────────────────────── */}
      <nav className="sticky top-0 z-50 border-b border-base-content/10 bg-base-100/80 backdrop-blur-md">
        <div className="max-w-3xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-primary font-black text-xl">◆</span>
            <span className="font-bold tracking-tight">TokenLaunch</span>
            <span className="badge badge-outline badge-xs ml-1">Arbitrum</span>
          </div>
          <ConnectButton
            showBalance={false}
            chainStatus="icon"
            accountStatus="avatar"
          />
        </div>
      </nav>

      {/* ── Content ─────────────────────────────────────────────────────── */}
      <div className="max-w-3xl mx-auto px-4 py-10">
        <TokenDashboard />
      </div>
    </main>
  );
}
