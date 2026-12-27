---
title: "最小训练、递归 SFT 与实验记忆"
collection: portfolio
permalink: /portfolio/training-experiment-framework/
published: true
order: 5
period: "持续迭代"
project_type: "OPEN SOURCE · TRAINING"
repository_url: "https://github.com/Ben3892/nano_model_experiment_framework"
project_status: "CPU 合成实验与契约测试，GPU 待验收"
role: "实验设计 · 训练与评测"
stack:
  - PyTorch
  - Pai-Megatron-Patch
  - Checkpoint Validation
  - Verifier-Guided SFT
  - Experiment Memory
  - Megatron Bridge
  - verl GRPO
  - OPD
excerpt: "以同 seed 对照和跨实验记忆验证训练配比；提供 Bridge 预训练、HF 导出、verl GRPO 与 OPD 入口，真实 GPU 与 benchmark 待验收。"
author_profile: true
share: false
comments: false
read_time: false
---

## 项目目标与模块地图

用可控的小模型实验，检查数据、训练目标、checkpoint 和评测如何衔接，再决定哪些改动值得进入更昂贵的训练。框架将预训练、监督微调（SFT）、带外部验证器的**递归自训练（RSI, Recursive Self-Improvement）**与**在线策略蒸馏（OPD, On-Policy Distillation）**放在统一入口与产物契约下，完整记录输入快照、配置、指标与模型产物。

公开仓库：[Ben3892/nano_model_experiment_framework](https://github.com/Ben3892/nano_model_experiment_framework)。

| 模块层 | 核心组件与缩写说明 | 当前验证边界 |
| --- | --- | --- |
| 本地最小训练 | PyTorch 小型稠密 GPT 与 Top-k 路由稀疏 MoE（支持断点续训与 SFT 热启） | CPU 合成算术与单测已通过 |
| 分布式适配 | [Pai-Megatron-Patch](https://github.com/alibaba/Pai-Megatron-Patch)（支持单卡与双卡数据并行 DP2 smoke、分布式 checkpoint 与原生 rollout） | 参数、清单与模拟 worker 契约已测；真实 A800 待验收 |
| 递归自训练与记忆 | RSI 生成器对照 + 借鉴 [SIM](https://arxiv.org/abs/2611.18856) 思路的 AutoResearch SQLite 跨实验记忆（可选 [DeepSeek Harness（DSH）](https://github.com/deepseek-ai/deepseek-harness) 提议器） | CPU 合成算术受控对照已验证流程；不外推至真实 benchmark |
| 外部全链路编排 | [Megatron-Bridge](https://github.com/NVIDIA-NeMo/Megatron-Bridge) 预训练 → HF 严格导出 → [verl](https://github.com/verl-project/verl) **组相对策略优化（GRPO, Group Relative Policy Optimization）** / OPD | dry-run 与模拟 worker 契约已测；真实 GPU 链路待验收 |
| 在线策略蒸馏 | 本地 PyTorch OPD（支持稠密/稀疏 MoE 学生，正向 KL / 反向 KL / JSD）与外部 `verl-opd` 入口 | 本地 CPU 合成测试已通过；外部 GPU 实训待验收 |

## 训练与 checkpoint

| 模块 | 当前实现 |
| --- | --- |
| PyTorch 预训练与 SFT | 支持小型 Dense GPT 和 Top-k 路由的稀疏 MoE；SFT 仅对 response 与 EOS 计算损失，支持从同后端预训练权重热启及完整断点续训。 |
| Pai-Megatron-Patch | 适配上游 Qwen3 训练入口，生成预训练与 SFT 输入、tokenizer 和启动配置；保留分布式 checkpoint 与训练日志。 |
| A800 验收脚本 | 提供单卡与双卡数据并行（DP, Data Parallel）smoke 脚本，核对拓扑、有限 loss、checkpoint 文件及 SFT 实际加载的父目录和 iteration。 |
| checkpoint 清单 | 检查 `metadata.json` 声明的分片/公共存储后端与版本，并将格式清单纳入文件摘要。 |
| 原生 Megatron rollout | 提供从 `torch_dist` checkpoint 加载并进行单卡采样的实现，固定加载 iteration 并检查 **tracker 漂移**（`latest_checkpointed_iteration.txt` 与预期步数不一致时报错）；单 rank 验收入口保存请求、启动配置、响应与加载日志。 |
| Megatron-Bridge 预训练 | 生成 Qwen3 配方与单节点启动参数，支持显式 mock 或 indexed corpus，检查训练结束时的分片 checkpoint。 |
| HF 权重导出 | 从指定 Bridge iteration 调用严格导出，检查 Hugging Face 配置、tokenizer 与权重或分片索引，供后训练接续。 |
| verl GRPO | 从本地 HF 模型与训练/验证 Parquet 启动**全分片数据并行（FSDP, Fully Sharded Data Parallel）** actor、vLLM rollout 和规则奖励，配置采样、reward 日志及最终 actor 产物。 |

## 训练 RSI：更新生成器能带来多少收益？ {#rsi-generator}

递归自训练（RSI）同时改变学生权重与下一轮训练样本的来源。为测出更新生成器带来的差异，两组学生都从本组当前晋级的 checkpoint 继续做 SFT。冻结组始终用初始种子模型生成样本，递归组用最近通过验证的模型生成样本。两组都用整数答案验证器筛选带 EOS 的正确回复，再混入回放数据。

| 生成器设置 | 合成盲测 pass@1 |
| --- | ---: |
| 初始种子模型，训练前参考值 | 15.00% |
| 冻结生成器，学生继续训练 | 71.25% |
| 更新生成器，学生继续训练 | 83.75% |

这次 PyTorch CPU 实验固定回放配比和随机种子 42。两组各跑四轮，各使用 29,440 个训练 token 位置和 7,680 个采样 token 位置。以冻结生成器为对照，递归组高出 **12.50 个百分点**。盲测只有 10 道个位数加零模板题，pass@1 按每题重复采样的答对比例取平均。这个差值仅描述该次 CPU 合成运行，跨种子复现和真实数学任务仍待验证。

每轮是否采用新权重由独立 dev 集决定。控制器比较同题正确率，检查增益门槛、按题配对 bootstrap 区间下界和各题族最大回退。正样本覆盖不足或连续未晋级时停止。在另一项提高晋级门槛的实验中，后两轮均未达标，最终保留了第二轮的权重。

[实验记录与复现命令](https://github.com/Ben3892/nano_model_experiment_framework/blob/a9c43405a2520ffdf31ec0d3228179145209c629/README.md#rsi-递归自训练) · [生成器与 checkpoint 选择](https://github.com/Ben3892/nano_model_experiment_framework/blob/a9c43405a2520ffdf31ec0d3228179145209c629/src/rsi/run_round.py) · [答案判分与晋级规则](https://github.com/Ben3892/nano_model_experiment_framework/blob/a9c43405a2520ffdf31ec0d3228179145209c629/src/rsi/evaluate.py)

可选的 DeepSeek Harness（DSH）接口只在控制器限定范围内提出 replay 比例建议；训练、验证和晋级条件全部由显式规则执行。

## 跨实验记忆：把旧证据变成可检验假设

参考 [SIM（Self-Improvement Memory，arXiv:2611.18856）](https://arxiv.org/abs/2611.18856) 保存优化理由、预测与评估上下文的思路，早期 CPU 实验固定 Torch RSI 执行器，只改变 replay 配比。SQLite 保存运行状态、可比协议、预算、指标与证据路径；对照先补同 seed 的 baseline，再检查初始化、rollout、数据及实际 token 预算是否匹配。失败、不可比和未过门槛的实验同样保留。

数据、权重、代码或预算变化会开启新协议。指定源协议后，控制器可用旧实验调整尚未探索候选的顺序，但仍须在目标协议运行新的配对对照。启动前保存假设与预测，测量后记录预测是否兑现；目标协议已有的可比结果优先于源经验。搜索期间不对 blind 集作答，最终盲测留到方案冻结后。

[公开 CPU 示例](https://github.com/Ben3892/nano_model_experiment_framework#autoresearch跨运行的实验记忆) 与 [跨实验记忆复盘]({{ '/blog/replay-memory/' | relative_url }}) 记录了旧经验改变候选顺序、随后被目标实验推翻的过程（`prediction_matched=false`）。这次复验只改变了回放配比。后续 [HF 实验入口](https://github.com/Ben3892/nano_model_experiment_framework/blob/27d14c8f7e49bf88f311a9a5cea0eaf7232f617e/src/research/run.py) 支持联合搜索回放配比与采样温度。[GSM8K 数据构建脚本](https://github.com/Ben3892/nano_model_experiment_framework/blob/27d14c8f7e49bf88f311a9a5cea0eaf7232f617e/src/datasets/gsm8k.py) 从训练集划出采样与回放数据，从官方测试集分别划出开发集和盲测集。搜索效率和完整 GSM8K 的模型得分仍待验证。

## 从预训练到 GRPO 的衔接

[外部训练入口](https://github.com/Ben3892/nano_model_experiment_framework/blob/main/scripts/external_train.py) 将 Megatron-Bridge 预训练、具体 iteration 的 HF 导出、verl GRPO 与 `verl-opd` 分成可独立调用的阶段。每阶段保存启动参数和控制台日志，子进程成功且目标产物检查通过后才写完成摘要；GRPO 也可直接使用已有的本地 HF 模型。

这些入口已合并，当前验证覆盖 dry-run 参数与模拟 worker 下的路径、失败处理和产物契约。真实 Bridge 训练、真实分片导出及 verl rollout/reward 仍需目标环境验收。它们尚未接入 AutoResearch 的固定 Torch RSI 研究协议。

## 在线策略蒸馏（OPD）

学生先采样回复，冻结教师在同一轨迹上打分，只对回复与 EOS 计算正向 KL、反向 KL 或 JSD。[本地训练入口](https://github.com/Ben3892/nano_model_experiment_framework/blob/a9c43405a2520ffdf31ec0d3228179145209c629/src/opd/run_opd.py) 支持稠密或稀疏 MoE 学生。[CPU 合成测试](https://github.com/Ben3892/nano_model_experiment_framework/blob/a9c43405a2520ffdf31ec0d3228179145209c629/tests/test_opd.py) 检查相同权重下自蒸馏的 KL 为零、教师权重逐字节保持固定，以及不同蒸馏目标下的更新。

在 [HF 跨规模 OPD 实现](https://github.com/Ben3892/nano_model_experiment_framework/blob/27d14c8f7e49bf88f311a9a5cea0eaf7232f617e/src/opd/run_opd.py) 中，学生可从无标签问题采样，教师对同一轨迹提供监督，也可混入带答案的回放样本。教师与学生可分置设备，蒸馏损失可分块计算。真实显存节省量和下游收益待实测。

外部 `verl-opd` 入口在启动前强制检查教师与学生的 tokenizer 对齐。公开测试使用模拟 worker 检查参数和产物；真实 GPU 上的采样、教师打分与学生更新仍待验收。

## 当前验证状态

**2026-11-23** 已合并 [A800 smoke 脚本与原生 Megatron RSI 接入](https://github.com/Ben3892/nano_model_experiment_framework/pull/2)。

**2026-11-25** 已合并 [checkpoint 清单校验与单 rank rollout 验收](https://github.com/Ben3892/nano_model_experiment_framework/pull/3)。新增测试覆盖缺失或不支持的格式清单、预期 iteration、单样本请求与产物契约；worker 使用模拟实现检查协议，真实 A800 加载与生成仍需在目标节点验收。

**2026-12-04** 已合并 [跨实验记忆与预测核对](https://github.com/Ben3892/nano_model_experiment_framework/pull/5)，支持跨运行续接、源协议召回与目标配对验证；公开实验仍是 CPU 合成算术。

**2026-12-06** 已合并 [Megatron Bridge 预训练、HF 导出与 verl GRPO 入口](https://github.com/Ben3892/nano_model_experiment_framework/pull/6)，以模拟 worker 检查阶段衔接，真实 GPU 运行待验收。

**2026-12-13** 合入 [Sparse MoE、本地 PyTorch OPD 与统一契约重构](https://github.com/Ben3892/nano_model_experiment_framework/commit/a9c43405a2520ffdf31ec0d3228179145209c629)，通过本地 CPU 合成测试与契约单测。

| 状态 | 范围 |
| --- | --- |
| 已有 CPU 实验记录 | PyTorch 小模型预训练、SFT 热启、递归/固定生成器对照，以及跨运行记忆和源预测的目标复验；均使用合成算术数据。 |
| 已合并、待目标环境验收 | A800 BF16 单卡/双卡 DP 训练、分布式 checkpoint、SFT 热启及 Megatron checkpoint 的递归 rollout。 |
| 已实现、仅契约验证 | Bridge 预训练、HF 导出及 verl GRPO/OPD 的参数、路径、失败处理及产物检查；worker 为模拟实现。 |
| CPU 合成测试通过 | PyTorch 在线蒸馏、稀疏 MoE 路由及学生更新。 |
| 后续计划 | 在 GPU 上验收 HF 自训练，并以独立盲测比较搜索效率。 |

CPU 合成实验用于验证流程与对照设计，其结果不能直接推广为真实模型能力提升。真实 A800 验收应以目标节点产生的日志、checkpoint 和验收汇总为准。

单 rank rollout 的验收目标是成功加载与生成；答案正确率由独立评测记录。

启动方式、产物约定和后续计划见 [README](https://github.com/Ben3892/nano_model_experiment_framework#readme)，A800 验收入口见 [scripts/a800_smoke.sh](https://github.com/Ben3892/nano_model_experiment_framework/blob/main/scripts/a800_smoke.sh)。
