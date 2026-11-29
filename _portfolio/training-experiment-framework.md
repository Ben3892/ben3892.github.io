---
title: "最小训练与递归 SFT 实验框架"
collection: portfolio
permalink: /portfolio/training-experiment-framework/
published: true
order: 5
period: "持续迭代"
project_type: "OPEN SOURCE · TRAINING"
repository_url: "https://github.com/Ben3892/nano_model_experiment_framework"
project_status: "CPU 实验已有记录，GPU 待验收"
role: "实验设计 · 训练与评测"
stack:
  - PyTorch
  - Pai-Megatron-Patch
  - Checkpoint Validation
  - Verifier-Guided SFT
excerpt: "以小模型验证预训练、SFT、checkpoint 和递归数据迭代；已合并 A800 验收脚本与原生 Megatron checkpoint rollout，真实 GPU 验证待完成。"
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

## 递归 SFT 的实验设计

每轮从当前晋级模型采样，用外部整数答案验证器筛选正确轨迹，混入固定 replay 后训练候选模型，再由独立 dev 集决定晋级或保留原模型。控制器记录生成器、父 checkpoint、数据入库情况、训练与采样预算，以及晋级或停止的原因；最终选定模型另做盲测。

框架同时提供固定生成器对照，便于在核对实际预算后分析收益是否来自生成器更新。数据拆分检查样本 ID、规范化 prompt 和题族的隔离；晋级结合增益阈值、按题配对 bootstrap 与题族回退限制。正样本不足、连续未晋级或预算触顶都会触发停止。

可选的 DeepSeek Harness 接口只在控制器限定范围内提出 replay 比例建议；训练、验证和晋级条件由显式规则执行。

## 当前验证状态

**2026-11-23** 已合并 [A800 smoke 脚本与原生 Megatron RSI 接入](https://github.com/Ben3892/nano_model_experiment_framework/pull/2)。

**2026-11-25** 已合并 [checkpoint 清单校验与单 rank rollout 验收](https://github.com/Ben3892/nano_model_experiment_framework/pull/3)。新增测试覆盖缺失或不支持的格式清单、预期 iteration、单样本请求与产物契约；worker 使用模拟实现检查协议，真实 A800 加载与生成仍需在目标节点验收。

| 状态 | 范围 |
| --- | --- |
| 已有 CPU 实验记录 | PyTorch 小模型预训练、SFT 热启及递归/固定生成器对照，使用合成算术数据验证流程。 |
| 已合并、待目标环境验收 | A800 BF16 单卡/双卡 DP 训练、分布式 checkpoint、SFT 热启及 Megatron checkpoint 的递归 rollout。 |
| 后续计划 | verl 与 OPD/RL 实验接入。 |

CPU 合成实验用于验证流程与对照设计，其结果不能直接推广为真实模型能力提升。真实 A800 验收应以目标节点产生的日志、checkpoint 和验收汇总为准。

单 rank rollout 的验收目标是成功加载与生成；答案正确率由独立评测记录。

启动方式、产物约定和后续计划见 [README](https://github.com/Ben3892/nano_model_experiment_framework#readme)，A800 验收入口见 [scripts/a800_smoke.sh](https://github.com/Ben3892/nano_model_experiment_framework/blob/main/scripts/a800_smoke.sh)。
