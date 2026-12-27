---
title: "Data and Evaluation Closed-Loop for Model Capability Enhancement"
collection: publications
category: manuscripts
permalink: /publication/data-and-evaluation-closed-loop/
published: true
order: 2
date: 2026-06-26
period: "2026-06-26"
project_type: "PREPRINT"
role: "共同第一作者（排第 2）"
repository_url: "https://github.com/Ben3892/data_evaluation_loop"
stack:
  - Capability Slices
  - Data-Eval Closed Loop
  - Error Attribution
  - Targeted Sampling
venue: "arXiv"
paperurl: "https://arxiv.org/abs/2606.28471"
excerpt: "以四维能力切片连接评测诊断与训练数据干预，在受控持续预训练中验证了 EOS 终止监督修复与数学操作组合定向采样。"
author_profile: true
share: false
comments: false
---

## 作者与署名

**Zhixuan Li\*, Jiangan Yuan\*, Han Xu**（\* 表示共同第一作者，Equal contribution）

共同第一作者（排第 2）。arXiv 编号 `2606.28471`（2026-06 期号），本页发布日期按 arXiv v1 实际提交日 `2026-06-26` 计。

## 研究简介

预训练阶段常用的聚合 Benchmark 分数混杂了样本分布、提示模板、解码配置与判分协议，难以直接指导下一轮数据干预。本文（[arXiv:2606.28471v1](https://arxiv.org/html/2606.28471v1)）提出以**能力切片（Capability Slice）**作为评测与训练数据之间的中间层，构建由三部分组成的分析工具链：

1. **评测样本四维分类**：在 16 个常用预训练基准上，按背景条件（Background Condition）、任务类型（Task Type）、求解操作（Solving Operation）与输出约束（Output Constraint）对样本拆解标注。
2. **非指令数据四维表征**：从内容世界（Content World）、语篇结构（Discourse Structure）、操作机会（Operation Opportunity）与监督密度（Supervision Density）刻画原始语料的可学信号。
3. **评测—数据双层映射规则**：结合与分类体系对齐的显式维度映射，以及面向复杂切片的 LLM 辅助启发式规则，将薄弱能力切片转化为可验证的数据干预假设。

## 受控持续预训练实测结果

论文在两组**各自独立的热启 checkpoint 与续训设置**下开展单变量对照实验（两组均在各自实验内固定模型架构、优化器与数据配比，不跨案例混用起始模型）：

- **案例 1（输出约束诊断定位 EOS 监督缺陷，§4.1，表 19、23、25）**：从案例一的热启 checkpoint 出发（热启 BBH 47.27、GSM8K 53.60、MATH Minerva 29.52），在 200B tokens（通用 50% / 数学 30% / 代码 20%）持续预训练后多数基准上升，但 BBH 从 **47.27** 骤降至 **25.14**（−46.82% 相对降幅）。对 5,545 条封闭集合/多选输出审计显示，金标答案作为前缀出现的比例由 50.39% 升至 **69.25%**，但前缀命中后的判对率从 99.82% 跌至 **37.34%**，根因是训练中 `<EOS>` 位置的 loss 被屏蔽。保持训练数据与其余设置不变，仅恢复 `<EOS>` 监督后，BBH 回升至 **66.44**（高于续训前 47.27），过滤后回复长度中位数从 96 字符回到 3 字符，前缀命中判对率恢复至 **99.69%**。
- **案例 2（操作组合诊断驱动数学定向采样，§4.2，表 26–28、32–33、式 11、图 6、图 9）**：从另一组独立的热启 checkpoint 出发（热启 BBH 60.51、GSM8K 69.67、MATH Minerva 41.92、AIME 2025 pass@1 0.05% / pass@128 6.67%、AIME 2026 pass@128 0.00%），聚合 GSM8K、MathQA、MATH（Minerva）共 9,304 条诊断样本做单操作、成对伴随退化与三元组非加性组合诊断；对命中样本按式 11 先选最高阶命中、再在该阶取最高 `Weak(F)` 分赋权，基于 Efraimidis–Spirakis 有界加权蓄水池采样（`d_max=2`）从 15B 数学合成指令池抽取 10B tokens，在固定 100B tokens（50/30/20 配比）与相同训练配方下对比常规未加权采样基线（Base）：
  - **MATH500 pass@128**：`77.20% → 81.00%`（+3.80 个百分点）
  - **AIME 2025 pass@128**：`6.67% → 26.67%`（+20.00 个百分点）
  - **AIME 2026 pass@128**：`6.67% → 26.67%`（+20.00 个百分点；热启 0.00%，pass@1 由 0.08% 升至 0.47%）
  - **切片归因**：Top-10 目标操作三元组切片在诊断集 few-shot 下平均变化 **+0.19 个百分点**（arXiv 公开稿图 6，8/10 提升），在 MATH500 `pass@128` 下全部 10 个切片提升、平均增益 **+4.47 个百分点**（图 9），通用评测整体未出现明显回退。

**结论与复现边界**：映射规则用于生成可检验的干预假设而非直接因果声明；公开仓库提供了离线题级评测闭环、AIME 整数判分与 12 条公开响应回放契约，完整论文训练复现需另行接入原始训练语料与对照 checkpoint。

## 相关链接

- [在 arXiv 查看论文（arXiv:2606.28471）](https://arxiv.org/abs/2606.28471){: target="_blank" rel="noopener noreferrer" }
- [能力诊断与题级评测闭环项目页]({{ '/portfolio/evaluation-diagnosis-loop/' | relative_url }})
- [数学与代码数据合成—过滤—评测闭环项目页]({{ '/portfolio/math-code-data-pipeline/' | relative_url }})
- [公开实现仓库（data_evaluation_loop）](https://github.com/Ben3892/data_evaluation_loop){: target="_blank" rel="noopener noreferrer" }
