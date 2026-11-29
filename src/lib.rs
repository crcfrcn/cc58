// Copyright (C) 2021 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: Apache-2.0
//
// Licensed under the Apache License, Version 2.0 (the "License");
// you may not use this file except in compliance with the License.
// You may obtain a copy of the License at
//
// 	http://www.apache.org/licenses/LICENSE-2.0
//
// Unless required by applicable law or agreed to in writing, software
// distributed under the License is distributed on an "AS IS" BASIS,
// WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
// See the License for the specific language governing permissions and
// limitations under the License.
#![cfg_attr(not(feature = "std"), no_std)]
#![warn(missing_docs)]
#![deny(unsafe_code)]

//! CC58 network registry. CitizenChain CN stays at 2027; the address wire format is unchanged.
use core::convert::TryFrom;
mod address_format;
mod error;
mod registry;
#[cfg(test)]
mod tests;
mod token;

pub use address_format::{from_address_format, Ss58AddressFormat};
pub use error::ParseError;
pub use registry::{
	from_known_address_format, Ss58AddressFormatRegistry, TokenRegistry, RETIRED_PREFIXES,
};
pub use token::{Token, TokenAmount};

#[cfg(feature = "std")]
use registry::PREFIX_TO_INDEX;
use registry::{ALL_SS58_ADDRESS_FORMATS, ALL_SS58_ADDRESS_FORMAT_NAMES};

/// CC58 name for the compatible address format.
pub type Cc58AddressFormat = Ss58AddressFormat;
/// Registered CC58 networks.
pub type Cc58AddressFormatRegistry = Ss58AddressFormatRegistry;
/// China CitizenChain's permanent address prefix.
pub const CHINA_PREFIX: u16 = 2027;

impl Ss58AddressFormatRegistry {
	/// Compatibility name used by existing sp-core defaults. This is China 2027,
	/// not a registration of Substrate/42; no other network is registered.
	#[allow(non_upper_case_globals)]
	pub const SubstrateAccount: Self = Self::CitizenchainCnAccount;
}

/// Smallest unallocated prefix, starting at 1 and skipping format reservations.
pub fn next_available_prefix() -> Option<u16> {
	(1..=16383).find(|prefix| {
		let format = Cc58AddressFormat::custom(*prefix);
		!format.is_reserved() && format.is_custom() && !RETIRED_PREFIXES.contains(prefix)
	})
}
