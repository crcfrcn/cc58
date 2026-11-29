# CC58

CC58 is the CitizenChain network address-prefix registry maintained by crcfrcn.
It is forked from [paritytech/ss58-registry](https://github.com/paritytech/ss58-registry), upstream commit `57344a5258f1abff8fdb4689e91ff594ca54f02d`.

The only initially registered network is **CitizenChain CN**, network `citizenchain-cn`, prefix **2027**, currency **GMB**, native decimals **2**. Other upstream network registrations have been removed.

## Address format

CC58 preserves the SS58 wire format: Base58 encoding, 14-bit prefix encoding, 32-byte AccountId and the existing Blake2b-512 checksum domain `SS58PRE`. Renaming the registry does not change existing China addresses. It does not change account derivation, balances, frozen genesis JSON or the genesis WASM. CC58 is an independently managed namespace, not a wire-level distinction from other SS58 ecosystems.

The Cargo package remains named `ss58-registry` so existing SDK dependency graphs can be patched without changing their types or account encoding. Its source must be pinned to this repository. Both `Cc58AddressFormat` / `Cc58AddressFormatRegistry` and existing `Ss58*` Rust names are available. The compatibility constant `Ss58AddressFormatRegistry::SubstrateAccount` resolves to China/2027, **not** Substrate/42; it exists only to satisfy existing SDK defaults and does not add a registry entry. JavaScript consumers use `@crcfrcn/cc58`.

## Allocation

`cc58-registry.json` is the single source of truth. New networks receive the smallest available prefix starting at **1**, skipping permanently allocated 2027, retired prefixes and format reservations **0, 46, 47**. The supported range is 1–16383. Reservations are format policy, not network registrations. Run `npm run --silent next-prefix` or Rust `next_available_prefix()` to find the next available value. Currently both return **1**.

A network identifier and prefix must be unique. China/2027 is permanent. Once a prefix is assigned it must never be renumbered or reassigned; removed networks must move to `retiredPrefixes`. Registration is reviewed through a pull request; it does not create a blockchain connection, trust relationship or bridge. Clients must verify network identity including genesis hash, rather than relying on the address prefix alone. Registry membership is not an address-decoding allowlist.

## Verification

```sh
cargo test
cargo check --no-default-features
npm ci --ignore-scripts
npm run build
npm run --silent next-prefix
```

Consumers replace the crates.io package using a root `[patch.crates-io]` entry pinned to a full commit of `https://github.com/crcfrcn/cc58.git`. Cargo patches are not inherited through path dependencies, so each independent consuming workspace needs its own patch. The China chain keeps the original frozen chain spec and genesis WASM.

## License

Apache-2.0. Upstream copyright and license notices are retained.
