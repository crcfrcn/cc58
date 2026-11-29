// Copyright (C) 2021-2022 Parity Technologies (UK) Ltd.
// SPDX-License-Identifier: Apache-2.0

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

use super::{
	next_available_prefix, Cc58AddressFormat, Cc58AddressFormatRegistry, Ss58AddressFormatRegistry,
	Token, TokenRegistry, CHINA_PREFIX,
};

#[test]
fn china_is_the_only_registered_network_and_next_allocation_is_one() {
	let all = Cc58AddressFormat::all();
	assert_eq!(all, &[Cc58AddressFormatRegistry::CitizenchainCnAccount]);
	assert_eq!(Cc58AddressFormat::all_names(), &["citizenchain-cn"]);
	let china: Cc58AddressFormat = all[0].into();
	assert_eq!(china.prefix(), CHINA_PREFIX);
	assert_eq!(CHINA_PREFIX, 2027);
	assert_eq!(next_available_prefix(), Some(1));
	// Old SDK default resolves to China, without a second registry entry.
	assert_eq!(Ss58AddressFormatRegistry::SubstrateAccount, all[0]);
}

#[test]
fn removed_networks_stay_unregistered_but_custom_decoding_is_separate() {
	for prefix in [1, 2, 5, 42, 100, 16383] {
		let format = Cc58AddressFormat::custom(prefix);
		assert!(format.is_custom());
		assert!(Cc58AddressFormatRegistry::try_from(format).is_err());
		assert!(!format.is_reserved());
	}
	for prefix in [0, 46, 47, 16384, u16::MAX] {
		assert!(Cc58AddressFormat::custom(prefix).is_reserved());
	}
	assert!(!Cc58AddressFormat::custom(2027).is_reserved());
}

#[cfg(feature = "std")]
#[test]
fn names_round_trip_and_removed_names_are_rejected() {
	for name in ["citizenchain-cn", "CITIZENCHAIN-CN"] {
		let registered = Cc58AddressFormatRegistry::try_from(name).unwrap();
		assert_eq!(registered.to_string(), "citizenchain-cn");
	}
	for name in ["substrate", "polkadot", "kusama"] {
		assert!(Cc58AddressFormatRegistry::try_from(name).is_err());
	}
}

#[test]
fn china_token_uses_native_fen_precision() {
	let china = Cc58AddressFormatRegistry::CitizenchainCnAccount;
	assert_eq!(china.tokens(), &[TokenRegistry::Gmb]);
	let token: Token = china.tokens()[0].into();
	assert_eq!(token.name, "GMB");
	assert_eq!(token.decimals, 2);
}

#[cfg(feature = "std")]
#[test]
fn token_formatting_supports_native_two_decimal_currency() {
	let token: Token = TokenRegistry::Gmb.into();
	assert_eq!(format!("{}", token.amount(123)), "1.230 GMB");
	assert_eq!(format!("{:?}", token.amount(123)), "1.230 GMB (123)");
	let whole = Token { name: "UNIT", decimals: 0 };
	assert_eq!(format!("{}", whole.amount(2)), "2.000 UNIT");
}
