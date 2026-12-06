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
excerpt: "以同 seed 对照和跨实验记忆验证训练配比；提供 Bridge 预训练、HF 导出与 verl GRPO 入口，真实 GPU 与 benchmark 待验收。"
author_profile: true
share: false
comments: false
read_time: false
---

## 项目目标

用可控的小模型实验，检查数据、训练目标、checkpoint 和评测如何衔接，再决定哪些改动值得进入更昂贵的训练。框架将预训练、SFT 和带外部验证器的递归 SFT 放在共享入口下，并记录输入快照、配置、指标和模型产物。

公开仓库：[Ben3892/nano_model_experiment_framework](https://github.com/Ben3892/nano_model_experiment_framework)。

## 训练与 checkpoint

| 模块 | 当前实现 |
| --- | --- |
| PyTorch 预训练与 SFT | 使用小型 Dense GPT；SFT 对 response 与 EOS 计算损失，支持从同后端的预训练权重热启。 |
| Pai-Megatron-Patch | 适配上游 Qwen3 训练入口，生成预训练与 SFT 输入、tokenizer 和启动配置；保留分布式 checkpoint 与训练日志。 |
| A800 验收 | 提供单卡与双卡 DP smoke 脚本，核对拓扑、有限 loss、checkpoint 文件及 SFT 实际加载的父目录和 iteration。 |
| checkpoint 清单 | 检查 `metadata.json` 声明的分片/公共存储后端与版本，并将格式清单纳入文件摘要。 |
| 原生 Megatron rollout | 提供从 `torch_dist` checkpoint 加载并进行单卡采样的实现，固定加载 iteration，并检查 tracker 漂移；单 rank 验收入口保存请求、启动配置、响应与加载日志。 |
| Megatron Bridge 预训练 | 生成 Qwen3 配方与单节点启动参数，支持显式 mock 或 indexed corpus，检查训练结束时的分片 checkpoint。 |
| HF 权重导出 | 从指定 Bridge iteration 调用严格导出，检查 HF 配置、tokenizer 与权重或分片索引，供后训练接续。 |
| verl GRPO | 从本地 HF 模型与训练/验证 Parquet 启动 FSDP actor、vLLM rollout 和规则奖励，配置采样、reward 日志及最终 actor 产物。 |

## 递归 SFT 的实验设计

每轮从当前晋级模型采样，用外部整数答案验证器筛选正确轨迹，混入固定 replay 后训练候选模型，再由独立 dev 集决定晋级或保留原模型。控制器记录生成器、父 checkpoint、数据入库情况、训练与采样预算，以及晋级或停止的原因；最终选定模型另做盲测。

框架同时提供固定生成器对照，便于在核对实际预算后分析收益是否来自生成器更新。数据拆分检查样本 ID、规范化 prompt 和题族的隔离；晋级结合增益阈值、按题配对 bootstrap 与题族回退限制。正样本不足、连续未晋级或预算触顶都会触发停止。

可选的 DeepSeek Harness 接口只在控制器限定范围内提出 replay 比例建议；训练、验证和晋级条件由显式规则执行。

## 跨实验记忆：把旧证据变成可检验假设

AutoResearch 将现有 Torch RSI 作为固定执行器，只改变 replay 配比。SQLite 保存运行状态、可比协议、预算、指标与证据路径；对照先补同 seed 的 baseline，再检查初始化、rollout、数据及实际 token 预算是否匹配。失败、不可比和未过门槛的实验也保留。

数据、权重、代码或预算变化会开启新协议。指定源协议后，控制器可用旧实验调整尚未探索候选的顺序，但仍须在目标协议运行新的配对对照。启动前保存假设与预测，测量后记录预测是否兑现；目标协议已有的可比结果优先于源经验。搜索期间不对 blind 集作答，最终盲测留到方案冻结后。

[公开 CPU 示例](https://github.com/Ben3892/nano_model_experiment_framework#autoresearch跨运行的实验记忆)记录了旧经验改变候选顺序、随后被目标实验推翻的过程。当前研究变量仅为 Torch CPU 的 replay 配比；尚未证明完整搜索更高效，也没有真实 benchmark 或 GPU 上的记忆收益验证。

## 从预训练到 GRPO 的衔接

[外部训练入口](https://github.com/Ben3892/nano_model_experiment_framework/blob/main/scripts/external_train.py)将 Bridge 预训练、具体 iteration 的 HF 导出、verl GRPO 分成可独立调用的阶段。每阶段保存启动参数和控制台日志，子进程成功且目标产物检查通过后才写完成摘要；GRPO 也可直接使用已有的本地 HF 模型。

这些入口已合并，当前验证覆盖 dry-run 参数与模拟 worker 下的路径、失败处理和产物契约。真实 Bridge 训练、真实分片导出及 verl rollout/reward 仍需目标环境验收。它们尚未接入 AutoResearch 的固定 Torch RSI 研究协议，OPD 也仍待实现。

## 当前验证状态

**2026-11-23** 已合并 [A800 smoke 脚本与原生 Megatron RSI 接入](https://github.com/Ben3892/nano_model_experiment_framework/pull/2)。

**2026-11-25** 已合并 [checkpoint 清单校验与单 rank rollout 验收](https://github.com/Ben3892/nano_model_experiment_framework/pull/3)。新增测试覆盖缺失或不支持的格式清单、预期 iteration、单样本请求与产物契约；worker 使用模拟实现检查协议，真实 A800 加载与生成仍需在目标节点验收。

**2026-12-04** 已合并 [跨实验记忆与预测核对](https://github.com/Ben3892/nano_model_experiment_framework/pull/5)，支持跨运行续接、源协议召回与目标配对验证；公开实验仍是 CPU 合成算术。

**2026-12-06** 已合并 [Megatron Bridge 预训练、HF 导出与 verl GRPO 入口](https://github.com/Ben3892/nano_model_experiment_framework/pull/6)，以模拟 worker 检查阶段衔接，真实 GPU 运行待验收。

| 状态 | 范围 |
| --- | --- |
| 已有 CPU 实验记录 | PyTorch 小模型预训练、SFT 热启、递归/固定生成器对照，以及跨运行记忆和源预测的目标复验；均使用合成算术数据。 |
| 已合并、待目标环境验收 | A800 BF16 单卡/双卡 DP 训练、分布式 checkpoint、SFT 热启及 Megatron checkpoint 的递归 rollout。 |
| 已实现、仅契约验证 | Bridge 预训练、HF 导出和 verl GRPO 的参数、路径、失败处理及产物检查；worker 为模拟实现。 |
| 后续计划 | OPD 训练；AutoResearch 接入 GPU/真实 benchmark 并比较完整搜索效率。 |

CPU 合成实验用于验证流程与对照设计，其结果不能直接推广为真实模型能力提升。真实 A800 验收应以目标节点产生的日志、checkpoint 和验收汇总为准。

单 rank rollout 的验收目标是成功加载与生成；答案正确率由独立评测记录。

启动方式、产物约定和后续计划见 [README](https://github.com/Ben3892/nano_model_experiment_framework#readme)，A800 验收入口见 [scripts/a800_smoke.sh](https://github.com/Ben3892/nano_model_experiment_framework/blob/main/scripts/a800_smoke.sh)。
