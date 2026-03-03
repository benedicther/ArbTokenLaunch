import { useReadContracts, useWriteContract, useWaitForTransactionReceipt, useAccount } from 'wagmi';
import { CONTRACT_ADDRESS, TARGET_CHAIN_ID, TOKEN_ABI } from '@/config/contract';

export function useTokenLaunch() {
  const { address, isConnected } = useAccount();

  // ── Batch all read calls ──────────────────────────────────────────────────
  const { data, refetch, isLoading } = useReadContracts({
    contracts: [
      { chainId: TARGET_CHAIN_ID, address: CONTRACT_ADDRESS, abi: TOKEN_ABI, functionName: 'max_supply' },
      { chainId: TARGET_CHAIN_ID, address: CONTRACT_ADDRESS, abi: TOKEN_ABI, functionName: 'circulating_supply' },
      { chainId: TARGET_CHAIN_ID, address: CONTRACT_ADDRESS, abi: TOKEN_ABI, functionName: 'locked_supply' },
      { chainId: TARGET_CHAIN_ID, address: CONTRACT_ADDRESS, abi: TOKEN_ABI, functionName: 'public_remaining' },
      { chainId: TARGET_CHAIN_ID, address: CONTRACT_ADDRESS, abi: TOKEN_ABI, functionName: 'months_vested' },
      { chainId: TARGET_CHAIN_ID, address: CONTRACT_ADDRESS, abi: TOKEN_ABI, functionName: 'owner' },
      ...(address
        ? [
            { chainId: TARGET_CHAIN_ID, address: CONTRACT_ADDRESS, abi: TOKEN_ABI, functionName: 'balance_of', args: [address] },
            { chainId: TARGET_CHAIN_ID, address: CONTRACT_ADDRESS, abi: TOKEN_ABI, functionName: 'has_claimed', args: [address] },
          ]
        : []),
    ],
  });

  const maxSupply       = (data?.[0]?.result as bigint | undefined) ?? BigInt(0);
  const circulating     = (data?.[1]?.result as bigint | undefined) ?? BigInt(0);
  const locked          = (data?.[2]?.result as bigint | undefined) ?? BigInt(0);
  const publicRemaining = (data?.[3]?.result as bigint | undefined) ?? BigInt(0);
  const monthsVested    = (data?.[4]?.result as bigint | undefined) ?? BigInt(0);
  const owner           = (data?.[5]?.result as `0x${string}` | undefined) ?? '0x';
  const userBalance     = address ? ((data?.[6]?.result as bigint | undefined) ?? BigInt(0)) : BigInt(0);
  const hasClaimed      = address ? ((data?.[7]?.result as boolean | undefined) ?? false) : false;
  const isOwner         = !!(address && owner && address.toLowerCase() === owner.toLowerCase());
  const canRelease      = isOwner && monthsVested > BigInt(0) && locked > BigInt(0);

  // ── Write: Claim ──────────────────────────────────────────────────────────
  const { writeContract: writeClaim, data: claimTxHash, isPending: isClaimPending } = useWriteContract();
  const { isLoading: isClaimConfirming, isSuccess: claimSuccess } =
    useWaitForTransactionReceipt({ hash: claimTxHash });

  const handleClaim = () => {
    writeClaim({ address: CONTRACT_ADDRESS, abi: TOKEN_ABI, functionName: 'claim' });
  };

  // ── Write: Release Locked ─────────────────────────────────────────────────
  const { writeContract: writeRelease, data: releaseTxHash, isPending: isReleasePending } = useWriteContract();
  const { isLoading: isReleaseConfirming, isSuccess: releaseSuccess } =
    useWaitForTransactionReceipt({ hash: releaseTxHash });

  const handleRelease = () => {
    writeRelease({ address: CONTRACT_ADDRESS, abi: TOKEN_ABI, functionName: 'release_locked' });
  };

  return {
    isConnected,
    address,
    isOwner,
    // Stats
    maxSupply,
    circulating,
    locked,
    publicRemaining,
    monthsVested,
    userBalance,
    hasClaimed,
    canRelease,
    isLoading,
    refetch,
    // Actions
    handleClaim,
    isClaimPending: isClaimPending || isClaimConfirming,
    claimSuccess,
    handleRelease,
    isReleasePending: isReleasePending || isReleaseConfirming,
    releaseSuccess,
  };
}
