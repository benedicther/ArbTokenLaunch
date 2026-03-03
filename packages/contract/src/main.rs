#![cfg_attr(not(any(test, feature = "export-abi")), no_main)]
#![cfg_attr(not(any(test, feature = "export-abi")), no_std)]

#[cfg(feature = "export-abi")]
fn main() {
    tokenlaunch::print_from_args();
}
