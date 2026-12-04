---
title: "能力诊断与题级评测闭环"
collection: portfolio
permalink: /portfolio/evaluation-diagnosis-loop/
published: true
order: 4
period: "持续迭代"
project_type: "OPEN SOURCE · EVALUATION"
repository_url: "https://github.com/Ben3892/data_evaluation_loop"
project_status: "已提供公开响应回放与契约校验"
role: "评测诊断 · 实验闭环"
stack:
  - Capability Slices
  - Process Annotation
  - AIME Scoring
  - Repeated Sampling
excerpt: "将能力切片、题级过程标注和重复作答统计连接到数据干预，支持 AIME 整数判分、公开响应回放与 pass@k。"
author_profile: true
share: false
comments: false
read_time: false
---

## BBH 从 47.27 降到 25.14，该补推理数据还是查训练目标？

同一 MoE 模型续训 200B tokens 后，GSM8K 从 53.60 升到 68.54，BBH 却大幅回落。两种解释会导向不同的训练决策。如果模型更难解出题，应该检查推理数据。如果它能写出答案却停不下来，先检查结束符（EOS）的监督就更有针对性。

**先看输出。** 在 5,545 条 BBH 输出审计中，热启与续训模型的处理后回复以金标答案开头的比例从 **50.39% 升至 69.25%**。只看这些前缀命中的回复，评分器的判对率却从 **99.82% 降至 37.34%**。许多回复在答案后继续生成，额外后缀中约六成以文档开始标记开头。检查训练样本发现，EOS 存在于序列中，其位置的 loss 被屏蔽了。

**再改一个变量。** 保持训练数据、架构、优化器和其他超参数相同，仅恢复 EOS 位置的监督。下图对比两组续训模型。

![恢复 EOS 监督前后，金标前缀命中率为 69.25% 与 69.31%，命中后的判对率为 37.34% 与 99.69%，BBH 得分为 25.14 与 66.44。](../../images/interview/eos.svg)

**训练决策。** 修复后 BBH 提高 **41.30 分**，处理后回复的长度中位数从 96 个字符回到 3 个。金标前缀命中率只差 0.06 个百分点，变化主要发生在模型已经写出答案之后。这个单变量实验支持修复终止监督，也说明严格匹配任务掉分时应同时检查原始生成、答案提取和终止位置。

## 什么时候确实值得调整训练数据？

在另一组数学实验里，先对 9,304 个诊断样本按求解操作及其组合分组。约束追踪与边界推理的单项错误率分别为 75.6% 和 74.3%。据此给含薄弱操作组合的合成样本更高采样权重，再用常规续训组作基线，检验难题覆盖是否改善。

| 独立评测 | 指标 | 常规续训 | 定向采样 | 差值（百分点） |
| --- | --- | ---: | ---: | ---: |
| MATH500 | pass@128 | 77.20% | 81.00% | +3.80 |
| AIME 2025 | pass@128 | 6.67% | 26.67% | +20.00 |
| AIME 2026 | pass@128 | 6.67% | 26.67% | +20.00 |
| AIME 2026 | pass@1 | 0.08% | 0.47% | +0.39 |

AIME 2026 的热启模型 pass@128 为 0%，常规续训本身已达到 6.67%。计算定向采样的额外收益，基准应取 **6.67%**。在 MATH500 上，选定的十个操作组合切片的 pass@128 全部提高，平均增加 4.47 个百分点。这支持用操作组合指导采样，也把结论限定在这套数据、切片和采样协议内。[实验分组与完整结果](https://github.com/Ben3892/data_evaluation_loop#6-case-study-2--diagnosis-aligned-targeted-sampling-for-mathematical-weakness)

## 当前实现

| 环节 | 实现范围 |
| --- | --- |
| 题级结果 | 以 `EvaluationResult` 记录模型、协议、样本、重复作答编号、答案和正确性。 |
| 过程归因 | 从显式步骤标注派生最早已确认的 `first_error`；`primary_error` 由外部标注指定，并校验对应步骤与证据。 |
| 重复作答 | 按题与协议统计尝试数、正确数和正确率，比较基线与候选模型的正确性迁移。 |
| AIME 适配 | 对最终答案做 0–999 整数规范化与确定性判分；原始响应模式按末尾 boxed 协议提取答案，无法定位时仍计入作答统计。 |
| 回放契约 | 固定公开响应的上游版本与文件校验和，按题回放提取、配对及迁移；拒绝同一统计组混用模型或同题金标冲突。 |
| `pass@k` | 按题计算采样估计并进行宏平均；作答数不足 `k` 时标记为缺失，同时报告有效题目覆盖。 |
| 工作台 | 导入和回放题级结果、查看错误标注及比较证据；评分与统计由 Python CLI 执行。 |

## 从诊断到训练决策

分析先区分答案错误、输出约束失败和过程错误，再检查问题是否集中在共享条件的能力切片中。针对稳定出现的失败模式，提出过滤、重采样或合成数据的候选干预，并通过固定评测协议下的对照实验判断收益是否落在目标切片上。

过程标注、答案正确性与重复作答结果分别保留：答对的轨迹可能含过程错误，答错且未审核的轨迹也可能没有可确认的错误位置。由此避免把一次回答或一个总分直接解释为能力变化。

## 验证范围与近期进展

**2026-11-20** 已合并 [AIME 整数答案判分与 pass@k](https://github.com/Ben3892/data_evaluation_loop/pull/2)。公开 fixture 使用真实赛事题目与金标，作答和步骤标注为手工构造，用于检查答案规范化、协议隔离、错误字段和重复采样统计。

**2026-11-25** 已合并 [公开 AIME 2024 响应回放与契约校验](https://github.com/Ben3892/data_evaluation_loop/pull/4)。回放用例包含两道真题、两个模型、每模型每题三次采样，共 12 条原始响应，检查最终答案提取、配对、迁移和题级宏平均。这是固定小切片的回归验收，不是完整 AIME 榜单评测。

**2026-11-28** 已合并 [启动命令与两组论文实验说明](https://github.com/Ben3892/data_evaluation_loop/pull/5)，分别说明 EOS 监督对照与按数学操作弱项重采样的控制变量、评测顺序和所需外部产物。公开入口可检查固定响应与统计链路，论文训练归因仍需原始训练数据、对照 checkpoint 和完整日志。

入口同时接受导入的最终答案与符合提取协议的原始响应。完整榜单复现仍需冻结题表、模型与 checkpoint、提示词、最终答案提取协议及采样记录；`first_error` 和 `primary_error` 依赖显式标注。

实现与输入契约见 [AIME 接入说明](https://github.com/Ben3892/data_evaluation_loop/blob/main/docs/AIME_INTEGRATION_zh.md) 和 [评测闭环实现说明](https://github.com/Ben3892/data_evaluation_loop/blob/main/docs/EVALUATION_LOOP_IMPLEMENTATION_zh.md)。

论文实验的复跑前提见 [启动与论文实验指南](https://github.com/Ben3892/data_evaluation_loop/blob/main/docs/PAPER_EXPERIMENTS_zh.md)。
