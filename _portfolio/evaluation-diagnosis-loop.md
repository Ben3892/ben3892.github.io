---
title: "能力诊断与题级评测闭环"
collection: portfolio
permalink: /portfolio/evaluation-diagnosis-loop/
published: true
order: 4
period: "持续迭代"
project_type: "OPEN SOURCE · EVALUATION"
repository_url: "https://github.com/Ben3892/data_evaluation_loop"
project_status: "离线评分与接口已实现"
role: "评测诊断 · 实验闭环"
stack:
  - Capability Slices
  - Process Annotation
  - AIME Scoring
  - Repeated Sampling
excerpt: "将能力切片、题级过程标注和重复作答统计连接到数据干预，已接入 AIME 整数答案判分与 pass@k。"
author_profile: true
share: false
comments: false
read_time: false
---

## 项目背景

单个 Benchmark 总分难以说明模型在哪些条件下失败，也不足以决定下一轮应该补充、过滤或重采样哪些数据。本项目用能力切片组织评测，再将题级结果、过程标注和干预后的对照结果放到同一条证据链中。

公开仓库：[Ben3892/data_evaluation_loop](https://github.com/Ben3892/data_evaluation_loop)。研究框架以背景条件、任务类型、求解操作和输出约束描述能力切片；工程实现提供离线题级评测与交互工作台，便于复盘失败模式和比较候选模型。

## 当前实现

| 环节 | 实现范围 |
| --- | --- |
| 题级结果 | 以 `EvaluationResult` 记录模型、协议、样本、重复作答编号、答案和正确性。 |
| 过程归因 | 从显式步骤标注派生最早已确认的 `first_error`；`primary_error` 由外部标注指定，并校验对应步骤与证据。 |
| 重复作答 | 按题与协议统计尝试数、正确数和正确率，比较基线与候选模型的正确性迁移。 |
| AIME 适配 | 对上游已定位的最终答案做整数规范化与确定性判分，支持合法的三位整数答案及规定的 boxed 形式。 |
| `pass@k` | 按题计算采样估计并进行宏平均；作答数不足 `k` 时标记为缺失，同时报告有效题目覆盖。 |
| 工作台 | 导入和回放题级结果、查看错误标注及比较证据；评分与统计由 Python CLI 执行。 |

## 从诊断到训练决策

分析先区分答案错误、输出约束失败和过程错误，再检查问题是否集中在共享条件的能力切片中。针对稳定出现的失败模式，提出过滤、重采样或合成数据的候选干预，并通过固定评测协议下的对照实验判断收益是否落在目标切片上。

过程标注、答案正确性与重复作答结果分别保留：答对的轨迹可能含过程错误，答错且未审核的轨迹也可能没有可确认的错误位置。由此避免把一次回答或一个总分直接解释为能力变化。

## 验证范围与近期进展

**2026-11-20** 已合并 [AIME 整数答案判分与 pass@k](https://github.com/Ben3892/data_evaluation_loop/pull/2)。公开 fixture 使用真实赛事题目与金标，作答和步骤标注为手工构造，用于检查答案规范化、协议隔离、错误字段和重复采样统计。

当前入口评估导入的最终答案。完整榜单复现仍需冻结题表、模型与 checkpoint、提示词、最终答案提取协议及采样记录；`first_error` 和 `primary_error` 依赖显式标注。fixture 验收本身不代表模型在完整 AIME 上的能力结果。

实现与输入契约见 [AIME 接入说明](https://github.com/Ben3892/data_evaluation_loop/blob/main/docs/AIME_INTEGRATION_zh.md) 和 [评测闭环实现说明](https://github.com/Ben3892/data_evaluation_loop/blob/main/docs/EVALUATION_LOOP_IMPLEMENTATION_zh.md)。
