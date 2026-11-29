# CC58

crcfrcn 维护的公民链地址编号注册表。源自 Parity Technologies 的地址注册库，保留原有许可证和版权，源提交为 `57344a5258f1abff8fdb4689e91ff594ca54f02d`。

中国公民链永久使用 **2027**，币种 **GMB**，精度 **2**。其他链严格依次分配 **1、2、3……2026**；**禁止 0，最大 2027**。46、47 正常参与连续分配。注销编号放入 `retiredPrefixes` 永久占位、不复用。有效与注销编号合并必须从 1 连续，2027 是唯一例外。

`cc58-registry.json` 是唯一注册数据源。登记项与链规统一使用 `name`、`id`、`chainType`、`protocolId`，地址和币种参数使用 `properties.cc58Format`、`properties.tokenSymbol`、`properties.tokenDecimals`。中国链名称为 `CitizenChainCN`，`id` 和 `protocolId` 均为 `citizenchain-cn`。国家码用 `countryCode`，冻结创世身份用 `genesisHash`，官网用 `website`。`signatureAlgorithms.transaction` 登记原生交易算法，`signatureAlgorithms.finality` 登记最终性算法；登记能力不覆盖链上实际认证策略。字段严格校验，不提供别名或回退读取。Rust 的 `REGISTRY` 和 `Cc58AddressFormatRegistry::entry()` 导出完整登记信息。`scripts/build.mjs` 负责校验、JavaScript 构建和查询下一编号，不另设校验或分配脚本。Cargo 包和 Rust API 分别为 `cc58`、`Cc58AddressFormat`、`Cc58Codec`（由 SDK 提供）；不保留旧名字的兼容别名。

地址仍使用原 Base58、14 位前缀编码和 32 字节账户，历史校验域字节 `53533538505245` 不变。编号管理收紧到 1–2027 不改变中国地址、账户派生或冻结创世。登记不代表跨链连接或资产互通。

```sh
node scripts/build.mjs --check
node scripts/build.mjs --next
npm test
npm run build
cargo test
cargo check --no-default-features
```

许可证：Apache-2.0。
