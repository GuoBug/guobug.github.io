---
layout: post
title: "再见，安娜的档案：千禧年的互联网结束了"
title_en: "Goodbye, Anna's Archive: The Millennium Internet Is Over"
date: 2026-12-18 17:00:00 +0800
categories: [Essay, Internet, AI]
pub_tag: "Open Knowledge & The End of the Millennium Internet"
math: false
read_time: "6 MIN READ"
summary: "2026 年 12 月 16 日，影子图书馆 Anna's Archive（安娜的档案）在疑似执法行动后挂出白底黑字的告别信。本文从 Calibre、Kindle 与 PT 站保种的千禧年互联网共识出发，回溯 2008 年亚伦·斯沃茨（Aaron Swartz）《游击队开放获取宣言》的精神底色，对照 2025 年 Kadrey v. Meta 诉讼材料中科技巨头一边通过 BitTorrent 抓取数十 TB 书库一边用脚本禁止做种的荒诞双标，记录开放知识基础设施向闭源围墙花园收缩的时代转折。"
summary_en: "On December 16, 2026, shadow library Anna's Archive replaced its search box with a plain black-and-white farewell notice after an apparent enforcement action. Tracing a line from Calibre, Kindle, and private-tracker seeding etiquette back to Aaron Swartz's 2008 Guerilla Open Access Manifesto—and contrasting it with the 2025 Kadrey v. Meta court filings revealing massive torrent scraping paired with anti-seeding scripts—this essay examines the shift from an open-sharing millennium internet to closed, metered AI walled gardens."
tags: [Open Access, Shadow Library, Annas Archive, Aaron Swartz, BitTorrent Seeding, Knowledge Infrastructure, AI Training Data, Walled Garden, Internet History]
series: "Tech & Internet Essays"
lang: "zh-CN"
seo_description: "2026 年 12 月 16 日，影子图书馆 Anna's Archive（安娜的档案）在疑似执法行动后挂出白底黑字的告别信。"
last_modified_at: "2026-12-23T03:28:01Z"
---

2026 年 12 月 16 日，Anna's Archive（安娜的档案）发了一封白底黑字的告别信。

熟悉的搜索框没了。公告说遭遇了“疑似执法行动”，团队已经失去了服务器和数据的访问权限，志愿者人还安全，大部分数据也还有备份，但他们自己写了一句：这大概率就是终点了。

<p align="center">
  <img src="{{ '/assets/images/annas-archive-farewell-notice.png' | relative_url }}" alt="Anna's Archive 官网 2026 年 12 月 16 日发布的告别公告截图：The end of Anna's Archive." width="723" height="293" />
</p>

往前看一年，其实早有征兆：1 月丢了 `.org` 域名，4 月 Spotify 拿到 3.22 亿美元缺席判决，5 月图书出版商拿到 1950 万美元缺席判决，8 月遭遇黑客攻击长时间宕机。到了年底，靴子落地。

四年前是 Z-Library。2022 年 11 月域名被封、运营者被捕，一群匿名档案保存者连夜把安娜的档案推上线，接过了接力棒。四年后，又轮到了安娜。

严格来说，知识本身并没有被烧光。数据大概率还躺在世界各地志愿者的硬盘和冷备份里。真正结束的，是一个低门槛、默认互相帮一把的互联网时代。

---

很多人怀念那个年代，外人总觉得是因为“白嫖方便”。其实不全是。

如果你经历过十年前的互联网，应该记得那种很朴素的秩序：

找一本书，先去论坛翻网盘、去影子库搜格式；下完丢进 Calibre，自己改元数据、插封面、转成 `mobi` 或 `azw3`，再推送到 Kindle。看完觉得不错，顺着书后的参考文献，又去把另外十几本翻出来。那时候看书是慢的，链路是长而粗糙的，但每一步都像在真实的图书馆里串门。

更早一点的 PT 站也是这样。下载完挂机保种，分享率掉了就老老实实传资源。没人签合同，但大家心里有一条默认共识：你拿走了别人存下的东西，就顺手帮后来的人留一份。

那时候的互联网，到处都是这种带着理想主义笨拙感的角落——字幕组、开源 Wiki、个人博客、影子图书馆、去中心化的种子。无数素未谋面的人自掏腰包买硬盘、交电费、顶风险，只是觉得：人类攒下来的这些东西，不该只锁在几家公司的付费墙后面。

这种朴素的共识，在更早的时候就有过最直白的宣言。2008 年 7 月，程序员、互联网活动家亚伦·斯沃茨（Aaron Swartz）写下了《游击队开放获取宣言》（*Guerilla Open Access Manifesto*），正面反击了外界贴在知识共享者身上的“海盗”标签：

> “它被称为偷窃或海盗行为，仿佛分享知识财富在道德上等同于劫掠船只和谋杀船员。但分享不是不道德的——它是一种道德义务。”

诚然，出版商和作者需要合理的版权回报，影子图书馆也一直活在法律的灰色地带，从来算不上完美的乌托邦。但亚伦·斯沃茨当年写下的那股劲儿，确实是千禧年互联网最底层的底色：相信信息流动本身就是一件好事。

---

讽刺的是，仅仅十几年后，这套秩序就彻底反了过来。

2025 年公开的美国法院诉讼材料（*Kadrey v. Meta* 案）给出了最荒诞的一个切片：Meta 曾通过 BitTorrent 从安娜的档案下载了至少 81.7 TB 的数据，此前还从 LibGen 下载了约 80.6 TB。他们的员工一边在内部抱怨做种的人少、速度慢，一边又专门写脚本阻止自己在下载完成后继续做种——原因很直白，怕上传带来额外的法律风险。

放在当年的 PT 站里，这种只下不传的吸血鬼，高低得被封号。

放到今天，它却成了新秩序的缩影：普通人用硬盘和带宽托起来的公共书库，被巨头成吨抽走，喂进闭源模型，再按 Token 打包卖回给所有人。真正刺痛人的往往不是版权执法本身，而是这种赤裸裸的双标：当个体为了学习去翻找资料时，它叫盗版；当巨头批量抓取它来训练商业模型时，它成了基础设施。而当年替后来者保存知识的那群人，如今连自己的服务器都登录不上了。

---

公平地说，现在的工具确实比过去强太多。

以前想摸清一个陌生领域，得找几本书，花几个星期硬啃；现在打开 AI，几分钟就能拿到一份结构工整、逻辑通顺的报告。

只是效率越快，越容易想起以前那种“慢”。以前顺着参考文献一本本翻书，虽然笨拙，但你握着原始文献的入口，随时可以自己去核对；今天 AI 递到嘴边的是咀嚼好的二手结论，而那座允许普通人推门进去查证的公共书架，正在一排排关灯。

<p align="center">
  <img src="{{ '/assets/images/illu-millennium-internet-closing-shelves.jpg' | relative_url }}" alt="千禧年互联网公共书架正在一排排关灯——表现主义厚涂油画插图" width="1344" height="756" loading="lazy" decoding="async" />
</p>

过去你以为免费、理所当然的开放索引，其实全靠上一代互联网人透支自己的时间和热情在硬撑。而今天，所有东西都在往围墙花园里收缩：内容要登录、接口要收费、链接在失效、数据成了少数几家公司付费墙后的筹码。以前人们默认知识应该流动，现在人们默认知识应该圈地。

我依然享受 AI 带来的生产力，但还是会怀念那个抱着 Kindle、折腾 Calibre、相信“有人会替后来者做种”的千禧年互联网。

谢谢你，Z-Library。  
谢谢你，安娜。


### 延伸阅读

- [译文：Anthropic 经济指数报告——暗流（Undercurrents）](/posts/2026/12/18/anthropic-economic-index-report-undercurrents-zh/)
- [社区的生命周期：从礼貌共识到好恶筛除](/posts/2026/09/28/community-lifecycle-physical-constraints/)
- [网红已死，“体验时代”降临：Dan Koe 个人品牌与数字手艺人方法论](/posts/2026/10/29/the-influencer-is-dead-experiential-era-dan-koe-digital-artisan/)
---

> **关于作者**  
> **郭强 (GuoBug)**，Product Engineer，做平台工程也做业务增长。  
> 开源项目与主页：[https://github.com/GuoBug](https://github.com/GuoBug) · [https://guobug.github.io](https://guobug.github.io)  
> 欢迎交流指教。
