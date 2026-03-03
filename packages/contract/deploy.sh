#!/usr/bin/env bash
set -euo pipefail

# ── TokenLaunch deploy script ─────────────────────────────────────────────────
# Requires: cargo-stylus, cast (Foundry), .env with PRIVATE_KEY + RPC_URL

source .env 2>/dev/null || true

RPC_URL="${RPC_URL:?Set RPC_URL in .env}"
PRIVATE_KEY="${PRIVATE_KEY:?Set PRIVATE_KEY in .env}"

echo "==> Checking contract..."
cargo stylus check --endpoint "$RPC_URL"

echo "==> Estimating gas (no transaction will be sent)..."
ESTIMATE_OUTPUT=$(cargo stylus deploy \
  --private-key "$PRIVATE_KEY" \
  --max-fee-per-gas-gwei 0.021 \
  --endpoint "$RPC_URL" \
  --estimate-gas)

echo "$ESTIMATE_OUTPUT"

EST_DEPLOY_GAS=$(echo "$ESTIMATE_OUTPUT" | grep -Eo 'Estimated gas for deployment: *[0-9]+' | grep -Eo '[0-9]+' | head -1 || true)
EST_ACTIVATE_GAS=$(echo "$ESTIMATE_OUTPUT" | grep -Eo 'Estimated gas for activation: *[0-9]+' | grep -Eo '[0-9]+' | head -1 || true)
if [[ -n "$EST_DEPLOY_GAS" || -n "$EST_ACTIVATE_GAS" ]]; then
  echo "Estimated deployment gas : ${EST_DEPLOY_GAS:-N/A}"
  echo "Estimated activation gas : ${EST_ACTIVATE_GAS:-N/A}"
fi

echo ""
read -r -p "Proceed with deploy and initialize? [y/N]: " APPROVE_DEPLOY
if [[ ! "$APPROVE_DEPLOY" =~ ^[Yy]$ ]]; then
  echo "Deployment cancelled."
  exit 0
fi

echo "==> Deploying TokenLaunch..."
DEPLOY_OUTPUT=$(cargo stylus deploy \
  --private-key "$PRIVATE_KEY" \
  --max-fee-per-gas-gwei 0.021 \
  --endpoint "$RPC_URL")

echo "$DEPLOY_OUTPUT"

CONTRACT_ADDR=$(echo "$DEPLOY_OUTPUT" | grep -oE '0x[a-fA-F0-9]{40}' | head -1)
echo "Contract deployed at: $CONTRACT_ADDR"
echo "$CONTRACT_ADDR" > deployed_address.txt

echo "==> Initializing contract (mints 50 founder tokens to deployer)..."
cast send "$CONTRACT_ADDR" "initialize()" \
  --private-key "$PRIVATE_KEY" \
  --rpc-url "$RPC_URL" 

echo ""
echo "✅ Done."
echo "   Contract  : $CONTRACT_ADDR"
echo "   Deployer gets 50 tokens immediately."
echo "   150 tokens unlock at 10/month (call release_locked() each month)."
echo "   300 tokens available for public claim (1 per address)."

