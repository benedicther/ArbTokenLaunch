#![cfg_attr(not(any(test, feature = "export-abi")), no_main)]
#![cfg_attr(not(any(test, feature = "export-abi")), no_std)]
extern crate alloc;

use alloc::string::String;
use alloc::vec::Vec;
use alloc::vec;
use stylus_sdk::{
    alloy_primitives::{Address, U256},
    alloy_sol_types::{sol, SolError},
    prelude::*,
};

// ── Constants ──────────────────────────────────────────────────────────────────
const MAX_SUPPLY: u64        = 500;
const FOUNDER_ALLOC: u64     = 50;   // 10% — immediate to deployer
const LOCK_ALLOC: u64        = 150;  // 30% — vested 10/month to deployer
const PUBLIC_ALLOC: u64      = 300;  // 60% — 1 token per public claimer
const MONTHLY_RELEASE: u64   = 10;
const MONTH_SECS: u64        = 30 * 24 * 60 * 60; // 30-day month
const TOKEN_NAME: &str       = "Real NoCode ARB";
const TOKEN_SYMBOL: &str     = "RNCA";
const TOKEN_DECIMALS: u8     = 18;

// ── Events ─────────────────────────────────────────────────────────────────────
sol! {
    event Transfer(address indexed from, address indexed to, uint256 amount);
    event Claimed(address indexed claimer);
    event LockReleased(uint256 amount);
}

// ── Errors ─────────────────────────────────────────────────────────────────────
sol! {
    error AlreadyClaimed();
    error PublicPoolExhausted();
    error NothingToRelease();
    error NotOwner();
    error NotInitialized();
    error AlreadyInitialized();
}

// ── Storage ────────────────────────────────────────────────────────────────────
sol_storage! {
    #[entrypoint]
    pub struct TokenLaunch {
        address owner;
        uint256 public_claimed;   // tokens taken from 300-token public pool
        uint256 lock_released;    // tokens released from 150-token lock to owner
        uint256 lock_start;       // block.timestamp at initialization
        mapping(address => uint256) balances;
        mapping(address => bool) has_claimed;
    }
}

#[public]
impl TokenLaunch {
    fn token_unit() -> U256 {
        let mut unit = U256::from(1u8);
        for _ in 0..TOKEN_DECIMALS {
            unit *= U256::from(10u8);
        }
        unit
    }

    fn to_base_units(tokens: u64) -> U256 {
        U256::from(tokens) * Self::token_unit()
    }

    // ── Setup ──────────────────────────────────────────────────────────────────

    /// One-time initialization. Grants founder allocation directly to deployer.
    pub fn initialize(&mut self) -> Result<(), Vec<u8>> {
        if self.lock_start.get() != U256::ZERO {
            return Err(AlreadyInitialized {}.abi_encode());
        }
        let deployer = self.vm().msg_sender();
        self.owner.set(deployer);
        self.lock_start.set(U256::from(self.vm().block_timestamp()));
        // Mint 10% (50 tokens) directly to deployer
        let founder = Self::to_base_units(FOUNDER_ALLOC);
        self.balances.setter(deployer).set(founder);
        self.vm().log(Transfer { from: Address::ZERO, to: deployer, amount: founder });
        Ok(())
    }

    // ── Public claim (60% pool) ────────────────────────────────────────────────

    /// Any address may claim exactly 1 token from the public pool (once only).
    pub fn claim(&mut self) -> Result<(), Vec<u8>> {
        if self.lock_start.get() == U256::ZERO {
            return Err(NotInitialized {}.abi_encode());
        }
        let caller = self.vm().msg_sender();
        if self.has_claimed.get(caller) {
            return Err(AlreadyClaimed {}.abi_encode());
        }
        let claimed = self.public_claimed.get();
        if claimed >= Self::to_base_units(PUBLIC_ALLOC) {
            return Err(PublicPoolExhausted {}.abi_encode());
        }
        self.has_claimed.setter(caller).set(true);
        self.public_claimed.set(claimed + Self::token_unit());
        let bal = self.balances.get(caller);
        self.balances.setter(caller).set(bal + Self::token_unit());
        self.vm().log(Transfer { from: Address::ZERO, to: caller, amount: Self::token_unit() });
        self.vm().log(Claimed { claimer: caller });
        Ok(())
    }

    // ── Vested release (30% lock) ──────────────────────────────────────────────

    /// Owner pulls any vested tokens from the 30% lock (10 tokens per 30-day period).
    pub fn release_locked(&mut self) -> Result<U256, Vec<u8>> {
        if self.vm().msg_sender() != self.owner.get() {
            return Err(NotOwner {}.abi_encode());
        }
        let elapsed = self.vm().block_timestamp() - self.lock_start.get().to::<u64>();
        let months_elapsed = elapsed / MONTH_SECS;
        let total_vested = Self::to_base_units((months_elapsed * MONTHLY_RELEASE).min(LOCK_ALLOC));
        let already_released = self.lock_released.get();
        if total_vested <= already_released {
            return Err(NothingToRelease {}.abi_encode());
        }
        let releasable = total_vested - already_released;
        self.lock_released.set(total_vested);
        let owner = self.owner.get();
        let bal = self.balances.get(owner);
        self.balances.setter(owner).set(bal + releasable);
        self.vm().log(Transfer { from: Address::ZERO, to: owner, amount: releasable });
        self.vm().log(LockReleased { amount: releasable });
        Ok(releasable)
    }

    // ── Read-only views ────────────────────────────────────────────────────────

    pub fn balance_of(&self, account: Address) -> U256 {
        self.balances.get(account)
    }

    /// Tokens actually distributed to wallets.
    pub fn circulating_supply(&self) -> U256 {
        Self::to_base_units(FOUNDER_ALLOC) + self.lock_released.get() + self.public_claimed.get()
    }

    /// Hard-capped total (never changes).
    pub fn max_supply(&self) -> U256 {
        Self::to_base_units(MAX_SUPPLY)
    }

    /// Tokens still locked in the vesting contract.
    pub fn locked_supply(&self) -> U256 {
        Self::to_base_units(LOCK_ALLOC) - self.lock_released.get()
    }

    /// Remaining public-claim slots.
    pub fn public_remaining(&self) -> U256 {
        Self::to_base_units(PUBLIC_ALLOC) - self.public_claimed.get()
    }

    /// Months elapsed since deployment (for UI progress).
    pub fn months_vested(&self) -> U256 {
        if self.lock_start.get() == U256::ZERO {
            return U256::ZERO;
        }
        let elapsed = self.vm().block_timestamp() - self.lock_start.get().to::<u64>();
        U256::from((elapsed / MONTH_SECS).min(LOCK_ALLOC / MONTHLY_RELEASE))
    }

    pub fn owner(&self) -> Address {
        self.owner.get()
    }

    pub fn has_claimed(&self, account: Address) -> bool {
        self.has_claimed.get(account)
    }

    /// Token metadata (hardcoded for now).
    pub fn name(&self) -> String {
        String::from(TOKEN_NAME)
    }

    pub fn symbol(&self) -> String {
        String::from(TOKEN_SYMBOL)
    }

    pub fn decimals(&self) -> u8 {
        TOKEN_DECIMALS
    }
}
