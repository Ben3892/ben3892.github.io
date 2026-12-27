---
title: "Let the Data Decide: Supervision Analysis, Capability Trade-offs, and Adaptive Objective Routing in Continued Pre-Training via Off-Policy Distillation"
collection: publications
category: manuscripts
permalink: /publication/let-the-data-decide/
published: true
order: 1
date: 2026-06-26
period: "2026-06-26"
project_type: "PREPRINT"
role: "共同第一作者（排第 1）"
repository_url: "https://github.com/Ben3892/domain_routing_distillation"
stack:
  - Off-policy Distillation
  - Continued Pre-training
  - Objective Routing
  - Token Diagnostics
venue: "arXiv"
paperurl: "https://arxiv.org/abs/2607.16246"
excerpt: "分析持续预训练中 Top-k 截断、温度缩放离线蒸馏与语言模型目标的梯度差异；在 100B tokens 受控续训中，领域条件路由将 AIME 2024 pass@128 从 23.33% 提高至 33.33%，但单次生成与部分常规评测仍存在权衡。"
author_profile: true
share: false
comments: false
---

## 作者与署名

**Jiangan Yuan\*, Zhixuan Li\*, Han Xu**（\* 表示共同第一作者，Equal contribution）

共同第一作者（排第 1）。arXiv 编号 `2607.16246`（2026-07 期号），本页发布日期按 arXiv v1 实际提交日 `2026-06-26` 计。

## 研究简介

离线策略蒸馏（Off-policy Distillation）已成为大模型持续预训练与剪枝恢复的核心手段，但标准语言模型目标（LM / NTP）与稀疏教师分布蒸馏目标（Forward KL）之间的能力分化及超参机理长期缺乏系统量化。本文围绕目标到能力（RQ1）与数据到目标（RQ2）两个问题展开：

1. **梯度分解与诊断指标**：推导证明学生分布会在梯度差中抵消（`Δg_i = 1[i=x] − q_i`），监督权衡取决于真实观测 token 是否落入教师 Top-k 支持集及其分得的概率质量；据此提出 `Coverage@k`、`OTRank`、`OTMass`、`CondOTMass`、`Top1Prob`、`Entropy` 与 `RawTopKMass` 七项诊断指标。
2. **正交控制自由度**：受控消融表明，截断规模 `k` 主导**覆盖率与尖锐度的权衡**，而温度 `τ` 在不改变支持集成员的前提下调节**支持集内部概率重分配**。
3. **自适应目标路由**：在 1B 语料抽样诊断中，通用、数学、代码的 `CondOTMass` 依次为 **49.58% / 65.56% / 82.58%**，教师熵由 **1.6553** 降至 **0.4932**，显示粗粒度领域标签与教师—数据一致性高度相关。

## 受控续训实测结果（[arXiv:2607.16246v1 表 10–15](https://arxiv.org/html/2607.16246v1)）

学生模型 `M₃`（24B 总参 / 4.5B 激活，自 DeepSeek V3 Base 671B/37B 经 `M₁ 128B → M₂ 59B → M₃ 24B` 三级剪枝蒸馏构建）在相同 100B tokens（通用 33% / 数学 40% / 代码 27%）上续训，教师为 DeepSeek V3.1 Base（Top-256, `τ=1`）：

<div class="table-scroll" markdown="1">

| 评测指标 | 采样次数 `k` / 协议 | 纯 LM (NTP) | 纯 KD (Forward KL) | 领域路由（通用 KD / 数学与代码用 LM） | 逐 Token 路由最佳参考 |
| --- | --- | ---: | ---: | ---: | --- |
| AIME 2024 | `pass@128`<span style="white-space: nowrap;">（zero-shot）</span> | 23.33% | 10.00% | **33.33%** | 13.33%（Entropy 0.5） / 10.00%（OTMass 0.9876） |
| AIME 2024 | `pass@1`<span style="white-space: nowrap;">（zero-shot）</span> | **0.57%** | 0.08% | 0.52% | 0.10%（Entropy 0.5） |
| AIME 2025 | `pass@128`<span style="white-space: nowrap;">（zero-shot）</span> | **23.33%** | 0.00% | **23.33%** | 16.67%（OTMass） / 6.67%（Entropy） |
| MATH-500 | `pass@128`<span style="white-space: nowrap;">（zero-shot）</span> | **84.40%** | 63.00% | 83.20% | 74.00%（OTMass 0.3678） / 70.40%（Entropy 0.1） |
| MBPP | `pass@1`（3-shot） | 53.00% | 54.80% | **58.40%** | 55.00%（Entropy 0.5） |
| BBH | 3-shot | 69.90% | 69.33% | **70.74%** | 70.50%（OTMass 0.3678） |
| MMLU-Pro | 5-shot | **43.98%** | 39.74% | 43.72% | 43.86%（Entropy 0.5） |

</div>

- **关键发现与权衡**：领域级路由并非在全部任务上全面占优。收益集中在 AIME 2024 多次采样覆盖（`pass@128` 从纯 LM 的 23.33% 升至 33.33%）与 MBPP（3-shot 58.40%）；AIME 2025 `pass@128` 为 **23.33%**（与纯 LM 持平）；AIME 2024 单次生成 `pass@1` 从 0.57% 变为 0.52%，未领先纯 LM；13 项常规评测相对逐项较强单目标呈 4 升 1 平 8 降（如 RACE 为 44.98% vs 46.89%/45.74%）。在同组对照中，逐 token 路由整体弱于领域路由，其中 `OTMass` 比仅依赖教师分布的 `Entropy` 更稳定（`Entropy 0.5` 在 RACE 上跌至 39.33%）。
- **MATH-500 基线记录说明**：沿用项目页说明，论文中 MATH-500 的纯 KD `pass@128` 基线有两处不同记录——初始单目标比较表为 `68.40%`，路由比较表（Table 11）为 `63.00%`。上表沿用路由比较表（Table 11）的基线，差异原因仍需核对原始评测记录。
- **结论边界**：上述结果为 `M₃` 24B/4.5B 100B tokens 受控续训实测；仓库中补充的匹配全局 KD 权重混合与随机路由对照目前仅完成 CPU 合成 smoke，尚待目标模型验证。

## 相关链接

- [在 arXiv 查看论文（arXiv:2607.16246）](https://arxiv.org/abs/2607.16246){: target="_blank" rel="noopener noreferrer" }
- [项目详情与完整消融分析]({{ '/portfolio/llm-distillation-objectives/' | relative_url }})
- [采样预算反转复盘（pass@1 vs pass@128）]({{ '/blog/routing-pass-k/' | relative_url }})
- [开源配置与实验启动器（domain_routing_distillation）](https://github.com/Ben3892/domain_routing_distillation){: target="_blank" rel="noopener noreferrer" }
