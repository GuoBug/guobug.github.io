---
layout: post
title: "别让两个 Agent 踩踏同一份代码：FerryCat 的零改盘提案、git apply 差分审计与 Worktree 隔离实战"
title_en: "Stopping Two Agents from Clobbering the Same File: Zero-Write Proposals, git apply Differential Security Audits, and Ephemeral Worktree Isolation in FerryCat"
date: 2026-12-01 20:00:00 +0800
categories: [AI, Architecture, Engineering]
pub_tag: "Zero-Write Proposals & Worktree Isolation"
math: false
read_time: "18 MIN READ"
summary: "当两个桌面 IDE 里的 AI 编程助手共享同一个本地代码仓库并同时改动文件，原本为了提效的并发协同很快就会演变成静默覆盖与脏状态死锁。本文复盘 FerryCat 在 ADR-0007 与 ADR-0008 中的演进：如何用 FERRYCAT_ROLE 裁剪工具面、用零改盘提案模式（write_mode: 'proposal'）和全文件 SHA-256 基线锁防写冲突，以及在一轮白盒安全审计与三平台 CI 中挖出的 6 个真实底层陷阱——包括 C 八进制 NUL 路径截断、GIT_CEILING_DIRECTORIES 祖先目录语义、Windows 全局 core.autocrlf 静默改写和 GitHub Actions 8.3 短路径逃逸误判，最终补齐临时 git worktree 隔离执行器与存储回收。"
summary_en: "When two desktop IDE coding agents share a local repository and mutate files concurrently, parallel AI collaboration quickly degrades into silent overwrites and dirty-tree conflicts. This retrospective dissects FerryCat's evolution across ADR-0007 and ADR-0008: role-scoped MCP surfaces (FERRYCAT_ROLE), zero-write patch proposals guarded by full-file SHA-256 baseline locks, and six real-world low-level traps uncovered during white-box security auditing and 3-OS CI—from C-quoted octal NUL path truncation and GIT_CEILING_DIRECTORIES proper-ancestor semantics to Windows core.autocrlf silent CRLF rewrites and 8.3 short-path mismatches—culminating in ephemeral git worktree isolation and terminal storage pruning."
tags: [AI Workflow Orchestration, DAG Engine, State Machine, MCP, Git Worktree, Security Audit, Differential Parsing, FerryCat, Product Engineering]
series: "FerryCat · Multi-Agent Contract Orchestration"
lang: "zh-CN"
image: "/assets/images/cover-ferrycat-proposal-worktree-isolation.jpg"
seo_title: "FerryCat：零改盘提案、git apply 差分审计与 Worktree 隔离"
seo_description: "当两个桌面 IDE 里的 AI 编程助手共享同一个本地代码仓库并同时改动文件，原本为了提效的并发协同很快就会演变成静默覆盖与脏状态死锁。"
last_modified_at: "2026-12-23T03:28:01Z"
---

> 项目开源地址：[GitHub - FerryCat](https://github.com/GuoBug/FerryCat) · 核心架构文档：[ADR-0007: 角色裁剪、零改盘提案与自愈信封](https://github.com/GuoBug/FerryCat/blob/main/docs/adr/0007-scoped-mcp-surface-proposal-patch-and-remediation_zh.md)、[ADR-0008: 终态存储清理、冲突导出与 Git Worktree 隔离](https://github.com/GuoBug/FerryCat/blob/main/docs/adr/0008-prune-patch-export-and-worktree-isolation_zh.md) · 测试验证：[Test 23 ~ Test 24](https://github.com/GuoBug/FerryCat/blob/main/test/run-all.ts)  
> 前篇专栏回顾：👉 [拒绝把日志当交付物：FerryCat v0.5.0 的防猜契约、智能注入与零配置沙箱]({{ '/posts/2026/11/09/never-guess-logs-as-deliverables-anti-guessing-delivery-envelope-and-safe-init/' | relative_url }})

把只读代码审查跑顺之后，真实开发里很快会冒出下一个更棘手的场景：我能不能让主 IDE 里的 Agent 继续写主线功能，同时把另一个重构或单测任务派给第二个 IDE 里的 Agent 并发改代码？

FerryCat 在 v0.5.0 之前的变更轨（ADR-0006）允许 Worker 直接在共享的 `workspace_root` 里原地改盘，并在交单时把改后 SHA-256 记入 `verified_sha256`。单线串行时这套机制运转得很稳，但只要两个宿主同时盯上同一个目录，麻烦立刻就来了：主 IDE 刚改了一半的函数，后台 Worker 直接落盘覆写；或者后台进程还在跑单测，人手切了分支，两边立刻互相踩踏。

过去这段时间，我沿着**AI 工作流编排**和**确定性工作流**的思路，全程通过 AI 结对编程（AI Pair Programming）与“边写边学”的方式，落地了 FerryCat 的 ADR-0007（v0.6.0）与 ADR-0008。整轮迭代拆成了两条并行的主线：一是从产品体验与协作边界出发，提出按角色裁剪工具面、零改盘提案模式、冲突补丁导出与历史存储回收；二是在大规模改完代码后，拉着 AI 对全部变更做了一轮逐行白盒安全审计，结果挖出了一连串藏在 `git apply` C 源码行为与 Windows 文件系统细节里的硬坑。

![别让两个 Agent 踩踏同一份代码 封面油画]({{ '/assets/images/cover-ferrycat-proposal-worktree-isolation.jpg' | relative_url }})

---

## 一、 先减摩擦再谈编排：工具面裁剪与并发指针预警

在动手改状态机之前，日常挂着两个桌面 IDE 跑工单时，有两个高频的体验痛点一直很磨人。

第一个痛点是宿主里的工具噪音和审批弹窗。FerryCat 加上新能力一共有 9 个 MCP 工具，如果发单宿主和接单宿主都全量挂载，大模型每轮对话都要白白吃进几千 Token 的工具 Schema；更烦的是，像 `inspect_mesh_state`、`verify_contract` 这种纯只读查询，部分桌面客户端因为不知道它们没有副作用，每次调用都要弹一次人工确认框，甚至偶尔还会看到发单侧的 Agent 自己误调 `poll_next_task`。

第二个痛点是派单盲区。开发者在窗口 A 连续派了两张改代码工单，如果它们锁定的文件列表有交集，系统在派单瞬间完全没有提醒，只能等后面撞车。

这两个节点上，我先明确了产品诉求，再和 AI 一起对照 `@modelcontextprotocol/sdk` 的原生规范与 SQLite 查询路径敲定了落地方案：

1. 补齐原生 `ToolAnnotations`：为所有 9 个工具显式标注 `openWorldHint: false`（纯本机 SQLite 与工作区操作，无外部网络请求）；纯只读工具标注 `readOnlyHint: true, idempotentHint: true`；不可逆终态 `fail_contract` 和写盘落地的 `apply_contract_patch` 标注 `destructiveHint: true`。
2. 引入 `FERRYCAT_ROLE` 与 `ferrycat init --role`：`full`（默认，9 工具）保持向后兼容，`requester` 仅暴露发单、查询、预检与落盘 4 个工具，`worker` 仅暴露认领、预检、交付、续期、退单、失败 6 个工具。传入非法角色值时直接向 `stderr` 报错并以非零状态码退出（Fail-Closed），绝不污染 `stdio` JSON-RPC 信道。
3. 派单期活跃指针重叠预警：`dispatch_contract` 在写入新工单前，会扫描同一规范化 `workspace_root` 下所有未逻辑过期的 `SUBMITTED` / `CLAIMED` 工单。一旦发现文件交集，立刻在返回值中附带结构化的 `overlapping_contracts` 列表与 `warning`，提示调用方改为串行或切换至零改盘提案模式。

<p align="center">
  <img src="{{ '/assets/images/flowchart-ferrycat-proposal-and-worktree-isolation.svg' | relative_url }}" alt="FerryCat ADR-0007 与 ADR-0008 零改盘提案、差分防线与 Worktree 隔离全景" width="960" />
</p>

---

## 二、 零改盘提案模式：为什么放弃“自动三方合并”

为了在共享工作区里彻底消除双 Agent 踩踏，ADR-0007 为 `implementation` 和 `test_generation` 任务引入了 `write_mode: "proposal"`（默认仍为 `"direct"`，保证既有脚本零破坏）。

它的状态流转很克制，没有往**DAG 状态机**里塞任何新状态，而是复用原有的 7 态契约并加了一道落盘闸门：

1. Worker 认领后，必须在磁盘零改动的前提下交付统一差异补丁 `proposed_patch`（复用 ADR-0004 的 1 次 TOCTOU 软失败缓冲——如果 Worker 忍不住改脏了磁盘，首次拦截为 `RETRY_NEEDED` 并续期，提醒还原文件后再交单）。
2. Requester 通过 `apply_contract_patch` 或 `ferrycat apply --id <ID> [--dry-run]` 审阅并原子落盘，成功后刷新 `verified_sha256` 并写入 `proposal_applied_at` 防重放。

这里有一个很关键的架构权衡：当主宿主在派单后修改了 `calc.ts` 的第 2 行，而 Worker 交回的补丁只改了第 90 行，`git apply` 的上下文窗口其实完全能贴上去，FerryCat 到底该不该放行，或者直接上 `git apply --3way`？

我和 AI 反复推演后，最终选择了更“死板”的方案：**全文件 SHA-256 严格基线锁**。只要目标文件在派单之后变过哪怕一个字节，哪怕改动相隔百行，`apply_contract_patch` 一律以 `PROPOSAL_CONFLICT` 拒绝，返回漂移文件清单与新旧哈希，严禁模糊合并，零写盘退出。

原因很简单：文本行号不重叠，不代表语义没有冲突。主 Agent 在文件顶部改了类型签名或共享常量，Worker 基于旧文件在底部写的实现就算合并进去了，也可能埋下静默逻辑错乱。为了不让开发者在遇到冲突时被迫去翻长 JSON 抠补丁，我们在 ADR-0008 补上了 `ferrycat apply --id <ID> --export-patch ./pending.patch`——遇到冲突时一键把库内补丁安全导出为 `.patch` 文件，交给人或主 Agent 显式决定怎么合并，并且复用敏感路径黑名单，默认拒绝覆盖已有文件（除非显式传 `--force`）。

同时，所有非 `COMPLETED` 分支与顶层报错都补齐了结构化自愈信封 `remediation: { action, retryable, hint }`，把原本靠模型猜自然语言的错误提示，收敛成了 `RESTORE_POINTERS_AND_VERIFY`、`FIX_PATCH_AND_RESUBMIT`、`RESOLVE_PROPOSAL_CONFLICT` 等 8 个机器可直接分支的枚举动作。

---

## 三、 白盒审计实战：在 `git apply` 与 Windows 里挖出的 6 个真实陷阱

ADR-0007 第一版写完、23 组测试全绿并且推送之后，看着改动量很大，我总觉得补丁解析和并发锁里还藏着没测到的边界，于是专门停下来做了一轮针对性白盒审计——不看表面功能，专门站在攻击者和极端并发的角度去拆自己的代码。

这一查，果然在 JS 解析器与 C 语言 `git apply` 的差分行为、SQLite 并发 CAS 以及 Windows 文件系统上，接连挖出了 6 个极具代表性的底层坑。

![补丁解析差分安全哨兵 概念插图]({{ '/assets/images/illustration-git-apply-differential-sentinel.jpg' | relative_url }}){: loading="lazy" decoding="async"}

### 1. C 引号八进制 `\000` 路径截断绕过
Git 的 diff 路径支持 C 语言转义引号（例如 `"b/path with space"`）。初版解析器把引号里的八进制序列简单还原后直接交给正则黑名单检查。AI 在审计时构造了一个极其刁钻的样本：

```diff
diff --git "a/.env\000.txt" "b/.env\000.txt"
new file mode 100644
--- /dev/null
+++ "b/.env\000.txt"
```

在 JavaScript 里，字符串末尾是 `.txt`，它绕过了以 `$` 结尾的 `.env` 黑名单，而且 `fs.existsSync` 对含 NUL 字节的路径不会命中；可一旦喂给底层的 C 语言 `git apply`，C 字符串遇到 `\0` 就会立刻截断，真实落盘目标直接变成了 `.env`。

我们在 [src/fingerprint.ts](https://github.com/GuoBug/FerryCat/blob/main/src/fingerprint.ts) 里把 `unquoteGitPath` 改成严格按字节掩码（`& 0xff`）解码全部 C 转义序列，并在解码后强制拦截 `[\x00-\x1f\x7f]` 控制字节，从根源封死了 NUL 截断。

### 2. 传统 Diff 时间戳后缀与 Win32 尾随点/空格
类似地，传统 unified diff 允许在 `+++ b/.env 2026-11-26 12:00:00 +0000` 后面附带时间戳，而 Windows 文件系统会自动剥离文件名末尾的点和空格（`".env."`、`".env "` 落盘后都会变成 `.env`），再加上 `.git/hooks/pre-commit` 这类非 `.git/config` 的执行钩子，原本单点匹配的黑名单都会被绕过。

最终加固方案把 `.git/config` 升级为整目录 `.git/**` 拦截，新增了路径段卫生检查（阻断 Win32 尾随点/空格与 NTFS `:` 数据流），无引号头行在空白符处严格截断，并且把符号链接文件模式黑名单升级为只放行 `100644` / `100755` 的严格白名单（同时拦截 `new mode 120000`、`0120000` 与子模块 `160000`）。

### 3. `-p1` 任意前缀剥离与 `git apply --numstat -z` 二次核验
哪怕 JS 侧解析器写得再严密，单靠 JS 去模拟 C 语言 `git apply` 的全部边界逻辑依然存在差分风险。比如 `--- sub/calc.ts` 在 `git apply` 默认 `-p1` 下会剥掉 `sub/` 直接改根目录的 `calc.ts`，而同一个块里重复出现 `--- /dev/null` 会污染前一个头的解析状态。

与其在 JS 里和 C 源码做无止境的猫鼠游戏，我们加了两道双保险：一是在 `proposed_patch` 中强制要求标准 `a/` 与 `b/` 前缀并禁止单块重复头；二是在正式 `git apply --check` 之前，先用 `git -c core.symlinks=false -c core.autocrlf=false apply --numstat -z -` 让 Git 自己吐出 NUL 分隔的真实目标路径集合，再与 JS 解析出的 `touchedPaths` 做集合精确比对，只要有一个路径对不上就立刻熔断拒绝。

### 4. `GIT_CEILING_DIRECTORIES` 的“真祖先目录”语义与 Windows 盘符大小写
测试把一个普通子目录放在父级 Git 仓库里面时，我们踩到了一个非常隐蔽的 Git 行为：在 `git apply` 环境变量里，如果只把当前 `workspace_root` 放进 `GIT_CEILING_DIRECTORIES`，Git 底层 `longest_ancestor_length()` 只认**真祖先目录**，不认 `cwd` 自己！结果 `git apply` 会直接往上爬到父级 `.git`，甚至在盘符大小写不一致时静默跳过 hunk 并返回退出码 `0`。

我们在 `buildSanitizedGitApplyEnv` 中彻底剥离了外部可能注入的 `GIT_DIR` / `GIT_WORK_TREE` 等 7 个环境变量，并把 `dirname(workspace_root)` 及其在 Windows 下的大小写盘符变体全部写入 `GIT_CEILING_DIRECTORIES`，同时在实测里捕获了 Windows 全局 `core.autocrlf=true` 会静默把 LF 文件改写成 CRLF 的问题，统一在命令参数里加上了 `-c core.autocrlf=false`。

### 5. `CLAIMED` 状态全链路 CAS 租约锁
在并发状态机审计中，我们还发现 `fulfillContract`、`releaseContract`、`extendTtl` 里几处 `UPDATE contracts SET ... WHERE id = ? AND status = 'CLAIMED'` 缺少了 `AND target_agent = ? AND COALESCE(claim_token, '') = ?` 的原子条件。在高并发抢占窗口下，过期 Worker 存在覆写新持有者工单的理论竞态。全部补齐 `claim_token` CAS 条件并严格校验 `changes === 1` 后，状态机才真正闭合。

### 6. GitHub Actions `windows-latest` 上的 8.3 短路径陷阱
代码推上 GitHub CI 后，Ubuntu 和 macOS 全绿，偏偏 `windows-latest` 在新建的 Worktree 测试里报出了 `WORKTREE_PATH_ESCAPE`。

顺着调用栈查下去，原因让人哭笑不得：GitHub Actions Windows Runner 的 `os.tmpdir()` 返回的是 DOS 8.3 短路径 `C:\Users\RUNNER~1\AppData\Local\Temp`。Node.js 默认的纯 JS 版 `fs.realpathSync` 不会展开 `RUNNER~1`，而 `git rev-parse --show-toplevel` 调用 Win32 原生句柄接口，把它展开成了 `C:\Users\runneradmin\...`。两边一做 `path.relative`，直接算出了一串 `..\..\RUNNER~1\...`，触发了防逃逸警报。

把路径规范化统一收口到 OS 原生句柄接口 `fs.realpathSync.native`（同时兼容 macOS 的 `/var` 到 `/private/var` 软链），并在测试套件里补入 Windows `%~sI` 短路径与 Junction 软链回归用例后，三平台矩阵终于全绿。

| 审计发现 / 平台陷阱 | 暴露风险 | 工程加固方案 |
| :--- | :--- | :--- |
| C 引号 `\000` 八进制路径 | JS 放行 `.txt`，C 层截断写入 `.env` | 按字节解码并拦截 `[\x00-\x1f\x7f]` 控制字节 |
| 时间戳后缀与 Win32 尾随点/空格 | 绕过 `$` 锚点黑名单覆盖 `.env` / `.git/hooks` | 整目录封锁 `.git/**` + 路径段卫生校验 |
| JS 与 C 解析器差分（`-p1` / 模式位） | 符号链接 `120000` 或目标路径偏移 | 仅放行 `100644`/`100755` + `numstat -z` 集合核验 |
| `GIT_CEILING_DIRECTORIES` 爬升 | 误认父仓库 `.git` 或静默跳过 hunk | 剥离 `GIT_DIR` + 注入 `dirname(ws)` 大小写变体 |
| Windows `core.autocrlf=true` | `git apply` 静默把 LF 文件改写为 CRLF | 显式注入 `-c core.autocrlf=false` |
| Windows 8.3 短路径（`RUNNER~1`） | Node 与 Git 路径不一致触发误报 | 统一采用 `fs.realpathSync.native` 规范化 |

---

## 四、 突破 512KB 与编译验证天花板：受控临时 `git worktree`

零改盘提案模式解决了共享工作区冲突，但它天然有两道物理天花板：

1. Worker 不能改盘，就没法在交单前对自己的修改真正跑一遍 `tsc` 或 `npm test` 做自检；
2. `proposed_patch` 上限 512KB 且不支持二进制产物，跨十几个文件的大重构或生成二进制资源时塞不进内存补丁。

在 ADR-0008 中，我们在不新增任何 npm 依赖、也不新增任何契约状态的前提下，在 `supervisor` 与 `daemon` 层引入了可选的 `isolation: "worktree"`（[src/worktree.ts](https://github.com/GuoBug/FerryCat/blob/main/src/worktree.ts)）：

![临时分离 Worktree 隔离岛 概念插图]({{ '/assets/images/illustration-ephemeral-worktree-sandbox.jpg' | relative_url }}){: loading="lazy" decoding="async"}

- 分离 `HEAD` 隔离运行：拉起子进程前，在 `os.tmpdir()/ferrycat-wt-*` 创建分离 `HEAD` 工作树，并校验临时树内的 `pointers` 与派单基线 SHA-256 完全一致（如果宿主有未提交改动导致与 `HEAD` 不符，直接报 `WORKTREE_HEAD_MISMATCH` 快速失败）。子进程在临时树里可以随意改文件、生成二进制、跑完整构建和测试，宿主 IDE 的文件监听器完全不受打扰。
- 双轨产物回收：在 `proposal` 模式下，Worker 只要在隔离树里改好代码并跑通测试，就算 stdout 没手动拼接 diff，Supervisor 也会自动用 `git add -N` 加 `git diff --relative HEAD` 提取标准 `proposed_patch`，宿主磁盘依旧零改动；在 `direct` 模式下，则突破 512KB 限制支持原始二进制 Buffer 原子同步回宿主，并在写盘前二次核验宿主基线 SHA-256（若执行期间人手改了宿主文件，立刻报 `WORKTREE_HOST_BASELINE_DRIFTED` 拒绝覆盖）。
- 崩溃孤儿工作树自愈：正常退出由 `finally` 块强制卸载并 `git worktree prune`；如果守护进程断电或异常崩溃，由于拉起前已在 `daemon-journal.jsonl` 预写了 `WORKTREE_CREATED`，重启后 `recoverFromJournal()` 在确认孤儿子进程退出后会自动回收残留的 `ferrycat-wt-*` 目录。更妙的是，因为崩溃的 Worker 从未碰过宿主 `workspace_root`，中断的隔离变更工单可以直接安全重回 `SUBMITTED` 队列，不用像普通改盘任务那样一刀切报废。

顺手也把高频使用后的存储治理补上了：`ferrycat prune --older-than 14d [--strip-blobs] [--vacuum]` 只针对终态工单做清理或大字段剥离（`--strip-blobs` 会保留整条工单的审计骨架和全部 SHA-256 哈希），应用层与 SQL `WHERE` 双重锁死绝不触碰 `SUBMITTED` / `CLAIMED` 活跃工单，并且刻意只作为本地 CLI 维护命令暴露，不放进 MCP 工具列表，防止大模型误删账本。

---

## 五、 工程代价与真实边界

没有任何隔离机制是免费的，这几项能力同样带着清晰的使用边界：

1. `isolation: "worktree"` 强依赖已提交的 `HEAD` 基线。如果宿主工作区里有尚未 `git commit` 的本地改动，直接开 worktree 会触发 `WORKTREE_HEAD_MISMATCH`。针对未提交缓冲区的轻量改动，还是应该用默认的 `isolation: "none"` 配合 `write_mode: "proposal"`。
2. 临时工作树检出存在磁盘 I/O 开销。中小型仓库创建一次 worktree 只需要几十毫秒，但超大型单体仓库的检出耗时与体积成正比，因此 `isolation` 默认保持 `"none"`，按需在具体 Handler 上开启。
3. 零改盘提案放弃了自动三方合并的便利。遇上并发编辑同一文件时，用户需要多执行一步 `--export-patch` 人工或交由主 Agent 决定合并策略，用这点操作摩擦换取绝不静默破坏代码语义的确定性。
4. `git apply` 与 `git worktree` 都要求本机 `PATH` 中具备可用的 `git` 可执行文件，脱离 Git 环境的纯目录工作区无法使用这两项能力。

---

## 六、 结语

从最初用 `node:sqlite` 搭起两个 IDE 之间的第一条消息总线，到今天跑通全部 24 组离线测试套件、三平台 CI 矩阵以及 5 步零改盘沙箱演练（`npx ferrycat demo --proposal`），这轮演进让我对**确定性工作流**和 **AI Workflow Orchestration** 的理解又扎实了一层。

很多时候，把多 Agent 协作跑通并不难，真正决定它能不能放心放进日常主力仓库的，往往不是上层 Prompt 写得多华丽，而是那些藏在 `git apply` 引号转义、Windows 短路径、SQLite CAS 乐观锁和崩溃预写日志里的脏活累活。

我深知自己水平有限，这一轮安全边界与隔离设计肯定还有未尽之处。项目源码和全部 ADR 都已开源在 GitHub，非常欢迎各位同行与资深架构师来仓库里 Code Review、提 Issue 或直接拍砖交流。

---

> 专栏与开源项目  
> **FerryCat（跨宿主 AI 智能体契约编排中枢）**：[https://github.com/GuoBug/FerryCat](https://github.com/GuoBug/FerryCat)  
> 往期推荐：👉 [拒绝把日志当交付物：FerryCat v0.5.0 的防猜契约、智能注入与零配置沙箱]({{ '/posts/2026/11/09/never-guess-logs-as-deliverables-anti-guessing-delivery-envelope-and-safe-init/' | relative_url }})
>
> **关于作者**  
> **郭强 (GuoBug)**，Product Engineer，做平台工程也做业务增长。目前主要在折腾 AI 工作流编排、DAG 状态机与确定性系统架构。  
> 开源项目与主页：[https://github.com/GuoBug](https://github.com/GuoBug) · [https://guobug.github.io](https://guobug.github.io)  
> 欢迎就工作流引擎架构、拓扑调度和低门槛开发体验交流指教。
