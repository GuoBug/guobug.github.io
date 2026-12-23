---
layout: post
title: "2026 AI 改变生活的一年"
title_en: "2026: The Year AI Changed How I Build and Live"
date: 2026-12-23 22:48:00 +0800
categories: [Essay, AI, Engineering]
pub_tag: "2026 Annual Technical Review"
math: false
read_time: "5 MIN READ"
summary: "2026 年项目技术回顾：从服务私域电商的喵喵会员积分系统，到从业务中剥离的 PatchCat（DAG 提示流编排器）、FerryCat（跨 Agent MCP 桥接器）与 EdgeCat（本地边缘推理网关），以及年底的冷思考——随着大模型与原生 Agent 能力跃升，决定暂停这三个开源项目，2027 年收口转向更有人愿意付费的真实业务问题。"
summary_en: "A 2026 technical retrospective: from the production Miao Membership points system powering private-domain e-commerce, through three open-source projects extracted from real pain points—PatchCat (DAG prompt workflow orchestrator), FerryCat (cross-agent MCP contract bridge), and EdgeCat (local-first Go inference gateway)—to a candid year-end decision to pause them as native agents mature and refocus 2027 on paid business problems."
tags: [Annual Review, AI Workflow Orchestration, DAG Engine, State Machine, Model Context Protocol, EdgeCat, FerryCat, PatchCat, Local-First, Product Engineering]
series: "Tech & Internet Essays"
lang: "zh-CN"
image: "/assets/images/cover-2026-ai-changed-life.jpg"
seo_title: "2026 AI 改变生活的一年"
seo_description: "2026 年项目技术总结：从业务脚本、PatchCat/FerryCat/EdgeCat 开源探索，到年底决定暂停造轮子、2027 年转向付费业务问题。"
last_modified_at: "2026-12-23T14:48:00Z"
---

快到年底，整理了一下过去十二个月写过的代码和文章。

如果非要用一句话概括这一年，大概是：**我花了大部分业余和顾问时间，试图把不确定的大模型，塞进确定性的工程框架里。**

2026 年的 AI 圈依然很热闹，每隔几周就有新名词和新范式。但在喵嗷呜科技工作室的私域电商业务里，以及做企业顾问（FDE）接触到的真实场景里，真正卡住落地的，很少是“模型不够聪明”，更多时候是流程跑着跑着就失控了。

于是这一年的技术投入，几乎都围绕着三件事展开：把业务流程跑通、把失控的模型关进笼子，以及在年底想明白哪些轮子其实不用再继续造了。

![从混沌走向秩序：青绿几何轨道碰撞赤橙漩涡的厚涂表现主义油画]({{ '/assets/images/cover-2026-ai-changed-life.jpg' | relative_url }})

## 一、今年最实在的产出：喵喵会员积分系统

如果要选一个今年投入最持续、也最有体感的技术项目，其实并不是 GitHub 上最复杂的开源仓库，而是直接服务私域电商的“喵喵会员积分系统”。

这个项目从 5 月份启动，用微信小程序和微信云开发搭起了第一版，下半年一直在陆续迭代。核心做的事情很朴素：打通快团团的订单数据，把它和会员积分、商品兑换接成一条完整的链路。

论技术难度，它远不如工作流引擎或推理网关。但它的价值非常直接——以前私域运营中需要大量人工核对订单的地方，现在可以自动流转，摩擦成本降下来了，业务闭环也就顺理成章地跑起来了。

有时候回头看，越是贴近真实交易和日常操作的系统，越不容易让人纠结“架构够不够酷”，因为用起来顺不顺手、能不能省时间，每天都会有答案。

## 二、从业务里剥离出来的三个开源项目

在工作室业务和日常开发工具中，我把一些与具体业务无关的通用逻辑剥离出来，陆续做成了三个名字都带“Cat”的开源项目。

这中间有一段很集中的高强度开发期：统计了一下 GitHub，今年一共 512 次贡献、104 个活跃日，其中 9 月（206 次）和 10 月（171 次）几乎每天都在提交代码。

![三条脉络的汇流：青绿荧光槽道抵住赤橙暗流的厚涂表现主义油画]({{ '/assets/images/illu-2026-three-cats-converging.jpg' | relative_url }}){: loading="lazy" decoding="async"}

- **PatchCat（AI 提示流编排器）**  
  最初叫 `ai-prompt-orchestrator`，技术栈是 React、TypeScript、Vite 和 FastAPI。它想解决的是单个工作流里的不确定性：用分层 Kahn 拓扑排序做 DAG 调度和波次并发，配合防原型污染的沙箱执行和结构化输出自愈循环，尽量让模型按预期吐出东西。9 月发 `v0.2.0` 的时候补齐了 77 个自动化测试，之后又陆续迭代了端侧检索、对话记忆和链路导出，一路推到了 `v0.4.18`，12 月初还在补 RAG 检索的相关性门槛和解释链。

- **FerryCat（跨 Agent 的 MCP 桥接器）**  
  用上多个 AI 编程宿主之后，上下文割裂和互相覆盖成了新的麻烦。10 月我用 Node.js 和 TypeScript 写了 FerryCat，用来在 Antigravity 和 WorkBuddy 这类宿主之间做确定性的 MCP 桥接，内置任务状态机和 Loop Guard（防死循环熔断器），避免 Agent 自己跟自己绕圈烧 Token。10 月发布到了 npm 和 Glama，后来又补上了文件 SHA-256 校验、守护进程和工作区隔离，最新版本停在 `v0.6.0`。

- **EdgeCat（本地边缘 AI 运行时与推理网关）**  
  前两个都是 TypeScript，到了 10 月底规划 EdgeCat 的时候，我换成了 Go，并搭好了 GitHub Actions 的 CI 流水线。它的初衷很明确：探索一个轻量、静态编译的本地推理网关，把并发控制、超时降级和出网隐私过滤收拢在本机或内网边界里。目前代码已经推进到了 `v0.2.0`，支持流式 SSE 的滑动窗口脱敏还原和本地记忆管理。

这三个项目连起来看，确实构成了一条很整齐的递进路线：先管住单条工作流，再管住多 Agent 协作，最后守住底层算力与隐私边界。如果只看提交记录，这一年的开源线算得上丰满。

## 三、博客、小工具和重新补课

除了业务系统和三个开源项目，今年还花了些时间在个人阵地和基础学习上。

上半年对个人博客 [guobug.github.io](https://github.com/GuoBug/guobug.github.io) 和几个轻量 Web 小应用做了持续重构。最直观的感受是，**今年大模型在编程能力和审美能力上的提升非常明显**。以前很多前端样式和排版细节需要自己反复抠，现在完成度和观感都比去年顺眼了不少。

输入方面，今年也刻意补了点课，免得一直停留在现有层面：6 月参加了 NVIDIA 深度学习学院的扩散模型课程；9 月到 10 月集中啃了斯坦福的 *Probability for AI*，顺便系统梳理了结构化输出、Eval（评估基线）和上下文工程这几个模块。

只写代码不写总结，很容易陷入局部最优。很多自以为想明白的取舍，动笔解释给别人听的时候，才会发现哪里还漏着风。

## 四、年底的一点冷思考

![沉静与回归：消散的赤橙风暴与稳固青绿基面厚涂表现主义油画]({{ '/assets/images/illu-2026-reflection-solid-ground.jpg' | relative_url }}){: loading="lazy" decoding="async"}

写到这里，本来可以顺势展望一下明年怎么把这三个“Cat”整合成一个大平台。但今年走到 12 月底，我反而停下来问了自己一个很现实的问题：

**这些项目，明年还有必要继续写下去吗？**

“暂时不了”。

这一年里，PatchCat 解决的调度和自愈，FerryCat 解决的多宿主交接，还有 EdgeCat 想做的网关治理，放在去年乃至今年上半年，都是实打实的工程痛点。但到了年底再回头看，大模型和原生 Agent 的能力涨得实在太快了。以前需要费不少劲搭外围框架、写状态机才能勉强做稳的事情，现在直接交给 Agent 来做，体验已经完全不一样，甚至不需要这些中间件，也能拿到同样甚至更好的效果。

做工程师最容易犯的一个错误，是因为在某个轮子上花了很多心血，就舍不得承认它正在被底层能力吸收掉。亲手把它们写出来、测试完、发过版本，对我来说已经是一次很扎实的训练；但如果需求本身正在变薄，继续往上堆功能，多半只是感动自己。

## 五、2027 年的打算

所以明年的技术原则其实很简单，只有三句话：

**少开新坑，多做收口，全面转向更有人愿意付费的业务问题。**

这三个开源项目暂时先搁置下来，保留代码和文档，当作今年这段探索的完整归档。至于精力，会更多放回像“喵喵会员积分系统”这样贴近具体场景、能直接减少运营摩擦、能带来真实回报的事情上。

技术变得越快，越没必要为昨天的方案恋战。看清楚哪些东西值得继续投入，哪些东西可以安心停下，大概也是今年最好的收获了。

---

> **关于作者**  
> **郭强 (GuoBug)**，Product Engineer，做平台工程也做业务增长。  
> 开源项目与主页：[https://github.com/GuoBug](https://github.com/GuoBug) · [https://guobug.github.io](https://guobug.github.io)  
> 欢迎交流指教。
