# CC58

CC58 是 crcfrcn 维护的公民链国家与地址编号登记库，为全节点、CitizenSDK、公民 App 和公民钱包提供一致的国家登记资料。各国公民链独立部署，并通过不同的 CC58 编号展示账户地址。

本项目源自 Parity Technologies 的地址注册库，源提交为 `57344a5258f1abff8fdb4689e91ff594ca54f02d`，保留原有版权及许可证。

## 功能与数据入口

- 源码库中的 `cc58.json` 是国家登记的唯一数据源，当前包含 195 条国家记录。每条记录提供国家代码、本国语言及中英文全称和简称、链标识、地址编号、原生币种参数、创世哈希、签名算法登记与官网。
- 各国全节点链规和轻节点链规同步所属国家的登记值；手机软件通过 CitizenSDK 的轻节点链规读取国家资料。各国静态机构设计归本国常量库，动态机构名称归链上登记。
- 中国公民链使用 **2027**，原生币种 **GMB**、精度 **2**。其它编号在 **1—2026** 中依次分配，**0 禁用**；已注销编号永久占位。
- Rust 接口从同一登记表生成；JavaScript 构建同时提供 ESM、CommonJS 和 TypeScript 类型声明。

## Rust 使用入口

Cargo 包名为 `cc58`，公开接口由源码 `src/lib.rs` 导出。`REGISTRY` 提供完整登记，`Cc58AddressFormat` 提供地址前缀类型，`Cc58AddressFormatRegistry::entry()` 查询对应登记项。例如：

```rust
let china = cc58::Cc58AddressFormatRegistry::CitizenchainCnAccount.entry();
assert_eq!(china.country_code, "CN");
assert_eq!(china.country_name.short_name_zh, "中华联邦");
assert_eq!(china.properties.cc58_format, 2027);
```

## JavaScript 与 TypeScript 使用入口

源码中的 JSON 文件是带 `registry` 等顶层字段的完整登记文档。运行构建后，`npm_dist/` 中的包默认导出国家记录数组，并附带类型声明：

```sh
npm run build
```

```javascript
import registry from './npm_dist/esm/index.js';

const china = registry.find(entry => entry.countryCode === 'CN');
console.log(china.countryName.short_name_zh);
```

生成包的 `package.json` 声明 ESM、CommonJS 及 TypeScript 入口；消费者使用生成包时，由对应工具读取入口声明。

## 校验与构建

在仓库根目录执行以下命令。`--check` 校验登记资料，`--next` 查询下一个可用编号，构建产物由产品脚本生成：

```sh
node scripts/build.mjs --check
node scripts/build.mjs --next
npm test
npm run build
cargo --config config.toml test
cargo --config config.toml check --no-default-features
```

版本以产品声明及已发布交付为准；依赖方使用已确认的提交与所属锁文件复现构建。

## 许可证

[Apache-2.0](LICENSE)。
