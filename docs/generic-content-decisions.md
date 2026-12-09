# 通用内容平台：需求澄清后的落地决策

## 1. 评论

- 评论不再特殊对待，变成内容类型 `review`
- 所有内容统一 `data JSONB`
- 评论字段：rating / content / media / author / product / channel / country
- 权限、审核、统计、购买校验通过类型 settings + 通用 API 实现

### 评论 JSON 化的代价

- 评分统计要用 JSONB 生成列 / 表达式索引
- 点赞不要放 JSON 里做高并发更新，建议独立 `content_reactions`
- 旧 comments 表先保留，做适配层，再逐步回填

## 2. ID

- 内部主键：UUID / ULID，字符串
- 外部业务 key：`domain-channel-product`
- `country` 单独字段，不默认拼进 key
- 唯一约束：`(type_id, content_key, country)`
- 只有确实需要按国家区分时才建多条；同一内容可 `country=null` 共享
- 不要把很长的复合 key 当数据库主键；索引按列建

## 3. 类型 / 字段

- 类型、字段全部全局共享
- 不在类型上绑域名
- 域名、渠道、产品、国家放在内容条目上
- 类型只负责 schema

## 4. 审核

```text
pending    用户提交，默认
approved   公开可见
rejected   拒绝
draft      管理员内部草稿（可选）
```

- 用户提交一律 pending，除非类型设置 autoApprove
- 公开 API 只返回 approved
- 管理员可批量通过/拒绝

## 5. 字段

```text
submit_enabled
submit_login_required
read_enabled
read_login_required
ai_enabled
```

读取登录和提交登录分开。

### 类型

```text
media
time
data(JSON)
float
text
textarea
source
account
```

- `source` 仅管理员可用；服务端 sanitize
- 自定义时间存 JSON ISO 字符串；系统时间用数据库 timestamptz
- 需要筛选/排序时再加生成列

## 6. 读取登录

不是二选一，按调用方分层：

| 调用方 | 方式 |
| --- | --- |
| 浏览器 / 嵌入组件 | OIDC（Logto） |
| 外部服务端 | API Key |
| 公开内容 | 匿名 |

- `read_login_required` 字段：未登录不返回值
- 已购买状态：OIDC token → Saleor token → 订单校验
- 购买校验只对配置了 `verifiedPurchaseOnly` 的类型生效

## 7. 嵌入方式

推荐：**Web Component + Shadow DOM**

- 样式隔离
- 不污染宿主页面
- 支持 OIDC 登录按钮
- 可服务端预渲染 fallback

iframe 作为强隔离备选；纯 JS 不作为主方案。

## 8. source 字段

- 只有管理员/白名单能写
- 前台 sanitizer 白名单
- 禁止 script / on* / javascript:
- 仍然建议 Markdown 优先

## 9. AI API 密码

- 存系统配置
- 加密存储（应用 Secret 派生密钥）
- 管理员可查看，但查看要审计
- 日志脱敏

## 10. 结论

采用：

```text
全局类型 + 全局字段
+ JSONB 内容
+ domain/channel/product/country 维度
+ pending/approved/rejected
+ OIDC + API Key 双通道
+ Web Component 嵌入
```

评论作为普通内容类型，但保留旧表适配与迁移期。
