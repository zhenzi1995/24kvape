# Storefront core 与皮肤

## 结构

```text
24kvape/
  packages/storefront-core/   ← 业务层（各站共用）
    src/lib | sdk | hooks | contexts
  src/                        ← 母版皮肤 A
    app | components | styles | config | i18n

website01/ … website05/      ← 皮肤 B–F（各自 UI / 配置 / 品牌）
  → 通过 file: 依赖引用母版 storefront-core
```

| 站 | 品牌 | 视觉 | 本地端口 |
| --- | --- | --- | --- |
| website01 | Bang Blaze | 薄荷绿 · 圆角柔和 | 3000 |
| website02 | NovaForge | 钢蓝 · 直角工业 | 3002 |
| website03 | EmberCloud | 暖橙 · 大圆角 | 3003 |
| website04 | FrostLine | 冰青 · 极简直角 | 3004 |
| website05 | PulseBar | 玫红 · 高对比胶囊 | 3005 |

## 改什么、不改什么

- **修购物车 / Saleor / 登录 / 秒杀解析** → 只改 `packages/storefront-core`
- **换站群长相** → 只改该站 `components` / `styles` / `config` / 首页与 PDP 布局
- 新站：复制皮肤目录，依赖同一 core，不要再复制一份 `lib/`

## 常用入口（写前台）

| 需求 | import |
|------|--------|
| 秒杀列表 | `@/hooks/catalog` → `useFlashDealProducts` |
| 运营配置 | `@/hooks/catalog` → `useStorefrontOps` |
| Banner 解析 | `@/lib/catalog` → `resolveHomeBanners(ops, fallback?)` |
| 商品/结账请求 | `@/sdk` → `api.catalog` / `api.checkout` |

UI 组件（筛选下拉、产品卡）留在皮肤；core 只出数据与规则。

## 本地开发

```bash
# 母版
cd 24kvape && npm install && npm run dev

# 分站（需能访问 ../24kvape/packages/storefront-core）
cd website01 && npm install && npm run sync:core && npm run dev   # :3000
cd website02 && npm run sync:core && npm run dev                 # :3002
# website03 :3003 · website04 :3004 · website05 :3005
```

各站通过 `packages/storefront-core` 引用业务层（`npm run sync:core` 从母版同步）。  
`src/{lib,sdk,hooks,contexts}` 链到本站该包。换皮只动 `components` / `styles` / `config` / 品牌资源。
