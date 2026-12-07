# 💰 来财 · Show Me The Money

[![npm version](https://img.shields.io/npm/v/@orrisai/show-me-the-money?label=npm&color=blue)](https://www.npmjs.com/package/@orrisai/show-me-the-money)
[![Latest release](https://img.shields.io/github/v/release/iamzifei/show-me-the-money?label=release&color=green)](https://github.com/iamzifei/show-me-the-money/releases/latest)
[![skills.sh](https://skills.sh/b/iamzifei/show-me-the-money)](https://skills.sh/iamzifei/show-me-the-money)
[![License: CC BY-NC 4.0](https://img.shields.io/badge/license-CC%20BY--NC%204.0-orange.svg)](LICENSE)
[![商业 / OEM 授权](https://img.shields.io/badge/%E5%95%86%E4%B8%9A%20%2F%20OEM-%E5%8F%AF%E6%8E%88%E6%9D%83-blue.svg)](COMMERCIAL-LICENSE.md)
[![ko-fi](https://ko-fi.com/img/githubbutton_sm.svg)](https://ko-fi.com/H2T024VDBG)

[English](README.md) | [中文](README.zh-CN.md) · **v3.1.0** · [这版更新了什么](#-v310-更新了什么) · [更新日志](CHANGELOG.zh-CN.md)

**给你的 AI 装上一套做生意的技能：找方向、定价、建站、找客户、看钱、做决定——每一步都有脚本检查，不靠 AI 嘴上保证。**

你只需要记一条命令 `/money`，然后用大白话说你卡在哪。它会从 21 个技能里挑对的那个。

**支持**：豆包 · WorkBuddy · Claude Code · Codex · Gemini CLI · Cursor，以及其他支持 Skills 的 Agent。

![演示：一条 /money 命令把「营收掉了 18%」交给营收归因，然后用脚本检查一个线上网站能不能发布](docs/images/demo.gif)

<sub>真实录屏：一个全新项目、装好技能、问一句大白话。[MP4 版](docs/images/demo.mp4)。演示用英文，中文提问效果一样。</sub>

[解决什么问题](#解决什么问题) · [怎么工作](#怎么工作) · [怎么装](#怎么装完全没接触过-ai-也能跟着做) · [21 个技能](#21-个技能) · [无人值守](#无人值守给托管产品用) · [许可](#许可)

---

## 解决什么问题

| 你卡在哪 | 你会拿到 |
|---|---|
| 不知道做什么 | 通过需求检验和「最窄切口」检验的方向，不是一堆头脑风暴 |
| 不知道收多少钱、怎么起步 | 定好价的方案，商业模式做过压力测试，附第一批客户从哪来 |
| 做了很多内容，没人记住我 | **只用你客户的原话**推出一句话定位：问题时刻 → 定位词 → 口号 → 成交话术 |
| 想做个能被搜到的免费工具站 | 先读搜索结果页、再看搜索量，选一个小站真能赢的词；建静态站；**发布前有脚本检查，title、canonical、sitemap、robots 有错就不让发** |
| 网站没流量 | 从 5–10 个候选里只挑 1–3 件事，每个没选的都写原因，证据带日期 |
| 这个月营收掉了，不知道为什么 | 拆成**客户数 × 每客买多少 × 单价**——三种原因的动作相反——并写明**不要做什么**。可以只读地拉 Stripe 数据 |
| 同时做好几个产品，时间不够 | 那份最稀缺的资源给哪条线、从哪条线抽。「挤一挤就有了」不算答案 |
| 一个客户占了大部分收入 | 他走了还能撑几个月、流失前兆、**禁止动作清单**（不给你做加推方案） |
| 这单要不要接 | 先判能不能回头，拆开不确定性、风险、机会成本，给判据——再落一条到期会回来找你的承诺 |
| 这个方案行不行 | 四个独立评审视角（投资人、客户、操盘、唱反调），只把分歧摆出来 |
| 写内容、邮件、帖子 | 选题先过供需检验；成稿过脚本：编造的数字、无来源的「第一」、没引原话的「客户常说」都会被拦下 |

## 怎么工作

![怎么工作：你说一句话，/money 从你的目标往回推、选一个技能，脚本检查结果，你拿到「做之前 → 做之后」，决定被记住](docs/images/how-it-works.svg)

- **按你的目标路由，不按关键词。** 每个技能写清自己「接手什么、交出什么」；`/money` 从你要的结果往回推，已经有的步骤直接跳过。
- **所有技能共用一套规矩**：不编数字、不编案例、不编原话；说清楚每件事是怎么核实的；结尾写「做之前 → 做之后」，不写「帮你省了几小时」这种推销话术。
- **AI 只会嘴上保证的事，交给脚本去卡。** 网站发布前的闸门、文案检查、精确加总的 Stripe 营收拆分、无人值守结果的校验器。脚本返回 1 就是没做完。
- **有量化。** 每个技能都在隔离环境里和「同一个模型、不装技能」对照跑。v3.0 实测：路由在 15 个基线用例里 15 个选对，在 66 次更难的「长得像」用例里 59 次选对；诊断 6 个用例过 4–6 个，同一模型不装技能只过 0–1 个。
- **只记住你定下的事。** 存档只记你亲口确认的决定；承诺到期会回来找你（`/money-state due`）。所有数据都在你自己电脑上。

---

## 怎么装（完全没接触过 AI 也能跟着做）

> 下面每一段都可以**直接复制粘贴**。哪一步卡住了，**把报错原样复制给 AI**，这是最快的办法。

### 方式一：一条命令，任何 Agent 都行（推荐）

```bash
npx skills add iamzifei/show-me-the-money
```

它会自己认出你在用哪个工具（Claude Code、Codex、Cursor、Gemini CLI、WorkBuddy……），把技能装到对的地方。装完在你的 AI 里输入 `/money`。

### 方式二：Claude Code

```bash
npx @orrisai/show-me-the-money
```

装到 `~/.claude/skills/`。重复运行也安全：不会覆盖你改过的文件，先备份旧版本，出错自动回滚。也可以用插件市场：

```bash
claude plugin marketplace add iamzifei/show-me-the-money
claude plugin install money@show-me-the-money
```

### 方式三：Codex（整段粘给它）

```
请帮我安装「来财 Show Me The Money」这套技能，来源是 GitHub 仓库 iamzifei/show-me-the-money。
执行：npx skills add iamzifei/show-me-the-money --agent codex --yes
装完确认 ~/.codex/skills/ 下有 money 开头的目录，然后告诉我装好了。
```

### 方式四：豆包（把地址发给它）

在豆包对话框发这一句，它会自己下载、读取、安装：

```
帮我创建技能：https://github.com/iamzifei/show-me-the-money/releases/latest/download/smtm-toolbox.zip
```

这是固定地址，永远指向最新版。以后出新版本，同一句话再发一次就升级了。

### 方式五：WorkBuddy / 豆包电脑版（上传）

1. 下载 **[smtm-toolbox.zip](https://github.com/iamzifei/show-me-the-money/releases/latest/download/smtm-toolbox.zip)**（不用解压）。
2. 豆包：左侧「技能·连接器·伙伴」→ 右上角「**+ 新建**」→ **上传技能**。WorkBuddy：专家·技能·连接器 → 添加技能 → 上传本地技能包。

   <img src="docs/images/doubao-1-new.png" width="340" alt="豆包：+新建 → 上传技能">

3. 把 zip 拖进去。

   <img src="docs/images/doubao-2-upload.png" width="400" alt="上传技能对话框">

这个 zip 是一张技能卡片，里面装着全部 21 个模块——因为这两个平台一个技能显示一张卡片。

### 方式六：克隆仓库（想看或改源码）

```bash
git clone https://github.com/iamzifei/show-me-the-money
cd show-me-the-money && node bin/cli.js install
```

### 第一次用

```
/money 新手                 ← 5 分钟引导演示，什么都不用输入（也可以 /money onboarding）
/money 我的 SaaS 有 200 个用户，但注册三个月没涨了，为什么？
```

### 升级 · 卸载

```bash
npx @orrisai/show-me-the-money@latest update     # 先问再装；加 --yes 跳过确认
npx @orrisai/show-me-the-money uninstall          # 先备份；你的 ~/.smtm 数据会保留
```

---

## 21 个技能

不用记——`/money` 会替你挑。

| 阶段 | 技能 | 做什么 |
|---|---|---|
| 入口 | `/money` | 路由：从你的目标往回推出下一步 |
| 找方向 | `/money-discover` | 通过需求检验和最窄切口检验的方向 |
| 做规划 | `/money-strategy` | 定价、商业模式压力测试、上市计划；`position`（用客户原话推一句话定位）、`iterate`（对标头部产品迭代） |
| 审方案 | `/money-panel` | 四个评审视角；`--lens investor\|customer\|operator\|skeptic` 单独跑一个 |
| 做产品 | `/money-product` | 带登录和支付的 MVP；或 `site`：过发布前闸门的静态、可被搜到的站 |
| 安全上线 | `/money-quality` | 代码评审、QA、安全和性能检查 |
| 被搜到 | `/money-seo` | `select` 选能赢的词 · `audit` 挑 1–3 件事 · `ai` 在 AI 回答里的可见度 |
| 写内容 | `/money-content` | 选题过供需检验；成稿过编造检查 |
| 发出去 | `/money-social` | 各平台的渠道计划和帖子 |
| 去卖 | `/money-outreach` | 冷邮件和合作邮件序列（只出草稿，你不点头不发） |
| 投广告 | `/money-ads` | 广告结构、文案、ROAS 监控 |
| 跑起来 | `/money-ops` | 定时任务、健康分、护栏、紧急停止 |
| 看钱 | `/money-finance` | 财务报告；`attribute`：营收为什么变 |
| 多条线 | `/money-portfolio` | `allocate` 分配 · `concentration` 集中度 · `dependency` 依赖 |
| 做决定 | `/money-decide` | 一个岔路口，给判据，落一条带日期的承诺 |
| 生意卡住 | `/money-diagnose` | 先找根因，再谈办法 |
| 记住 | `/money-state` | `save` · `restore` · `report` · `due` |
| 攒经验 | `/money-learn` | 下次每个技能都会读到的规律 |
| 回顾 | `/money-retro` | 每周：定了什么、上了什么、卡了什么 |
| 固化 | `/money-skillify` | 把跑通的做法变成项目专属技能 |
| 更新 | `/money-upgrade` | 在对话里安全更新 |

v3.0 改名、v3.1 移除旧名：`/money-save`、`/money-restore`、`/money-report` → `/money-state …`；`/money-review-*` → `/money-panel --lens …`。升级时会先备份再删掉旧目录。

---

## 无人值守（给托管产品用）

任何技能都可以不需要人在旁边就跑——给定时任务或托管后端用。带上 `mode: headless` 的 brief，技能不提任何问题，缺的信息放进 `human_queue`，返回一个经过 schema 校验的 JSON 结果。

| 权限档 | 允许 |
|---|---|
| `draft`（默认） | 写文件、开 PR、出草稿 |
| `publish` | 部署页面、发帖、发消息 |
| `spend` | 投广告、买域名、付费 API——在 brief 的预算内 |
| `charge` | 建价格、收款链接、开通结账 |

每个对外动作都写进审计日志；`SMTM_HOME` 让每个租户有自己的状态目录。详见 `skills/money/references/contracts/permissions.md`。

---

## ✨ v3.1.0 更新了什么

**更轻、可量化。**

- **启动只要一次调用**：共享规则用到才读，无人值守运行的工具调用大约少一半。
- **21 个技能全部有评测**（新增 52 次运行：装技能 41/52，同一模型不装技能 35/52）。
- `/money-panel` 缺输入时写成假设照样评，不再拒绝；`/money-learn` 对「已验证」更严格；`/money-skillify` 直接出草稿；`/money-ops` 自动运行时守住目标；内容加了分享测试和争点分层。
- **移除** v3.0 的旧名（`/money-save` 等 → `/money-state`，`/money-review-*` → `/money-panel --lens`）。

v3.0.0 要点：新增 `/money-portfolio`、`/money-decide`、`/money-state`；财务归因、一句话定位、带发布前闸门的建站模式、SEO 三模式；无人值守模式。完整内容见 [CHANGELOG.zh-CN.md](CHANGELOG.zh-CN.md)。

---

## 为什么做这个

我零员工，一个人运营数十款面向海外市场的软件产品。这些技能是我自己做生意用的方法，改写成 AI 能照着做、脚本能检查的形式。v3 是拿我自己的一个真实网站上线一个新页面来验证的：从选定关键词到页面上线、通过发布前闸门，大约两分钟。

**作者** · [X / @jamesai](https://x.com/jamesai) · [小红书 / 在悉尼和稀泥](https://www.xiaohongshu.com/user/profile/5af26425e8ac2b0a9bc030d2)

## 隐私

- **所有数据都在本地。** 画像、经验、存档、承诺和使用计数都是 `~/.smtm/`（或 `$SMTM_HOME`）下的普通文件，不会上传。套件自己唯一会发的网络请求是 npm 版本检查，离线时静默失败。读取 Stripe 或检查线上网站的脚本，只在你（或经你同意的技能）调用时才运行。
- **随时清空**：删除 `~/.smtm/` 即可。
- **利益披露**：技能需要 AI API key 时，可能会提到 [ccapi.ai](https://ccapi.ai) 作为一个选项。ccapi.ai 由本套件作者运营。用你自己的 key 永远可以。

## 许可

**CC BY-NC 4.0**——个人使用、内部工具、学习和研究免费，需署名。
要拿去卖、嵌进你收费的产品或服务、再分发，或者去掉署名，需要**商业 / OEM 授权**（年度或永久）：见 [COMMERCIAL-LICENSE.md](COMMERCIAL-LICENSE.md)，或发邮件到 <james@orris.ai>。

[更新日志](CHANGELOG.zh-CN.md) · [问题反馈](https://github.com/iamzifei/show-me-the-money/issues)
