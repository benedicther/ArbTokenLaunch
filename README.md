# ArbTokenLaunch — No-Code DAO Token Dashboard on Arbitrum

A minimal Stylus (Rust) ERC-20 token with fixed supply, founder vesting, and a public claim mechanism, plus a Next.js dashboard frontend.

## Token Distribution (Max Supply: 500)

| Allocation | Amount | Details |
|---|---|---|
| Founder (deployer) | 50 (10%) | Minted immediately on `initialize()` |
| Vesting lock | 150 (30%) | Releases 10 tokens/month to deployer over 15 months |
| Public claim | 300 (60%) | 1 token per address — first come, first served |

## Project Structure

```
packages/
  contract/     # Stylus Rust ERC-20 smart contract
  frontend/     # Next.js dashboard (wagmi + RainbowKit + DaisyUI)
```

## Quick Start

### 1. Deploy the Contract

```bash
# Add PRIVATE_KEY and RPC_URL to packages/contract/.env
cd packages/contract
bash deploy.sh
```

Copy the deployed address into `packages/frontend/.env.local`:

```
NEXT_PUBLIC_CONTRACT_ADDRESS=0x...
NEXT_PUBLIC_WALLET_CONNECT_ID=your_wc_id
```

### 2. Run the Frontend

```bash
make install
make dev
# → http://localhost:3000
```

## Contract API

| Function | Access | Description |
|---|---|---|
| `initialize()` | Anyone (once) | Mints 50 tokens to deployer, starts vesting clock |
| `claim()` | Any address | Claims 1 token from public pool (once per address) |
| `release_locked()` | Owner only | Pulls any newly vested tokens (10/month) |
| `balance_of(addr)` | View | Token balance |
| `circulating_supply()` | View | Tokens in wallets |
| `locked_supply()` | View | Tokens still in vesting |
| `public_remaining()` | View | Unclaimed public tokens |
| `months_vested()` | View | Elapsed 30-day periods since deploy |

## Running on Arbitrum Sepolia (testnet)

```bash
RPC_URL=https://sepolia-rollup.arbitrum.io/rpc
```

Get testnet ETH: https://faucet.triangleplatform.com/arbitrum/sepolia

Deployed contract addresses:
- Arbitrum Sepolia: `0x668a83cfb62be218f9fb1c47b3e24c466a2e9101`
- Arbitrum One: `0x1Da2ce71c789E43775c374920b345998B1F72abC`

This project was built using this MCP: ARBuilder
https://github.com/Quantum3-Labs/ARBuilder