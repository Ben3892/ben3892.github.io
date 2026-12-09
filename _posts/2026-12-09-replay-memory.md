---
title: "少训练一步，旧实验的预测还成立吗？"
permalink: /blog/replay-memory/
experiment: training-experiment-framework
excerpt: "在合成算术实验里，把训练从 20 步改为 19 步，回放配比的配对差值改变了方向。"
comments: false
related: false
share: false
read_time: false
---

递归 SFT 每轮会把新筛出的正确轨迹与历史样本混合。若提高历史样本占比曾经有效，换一套训练设置后，能否优先尝试同一个配比？

## 旧记录如何改变下一次选择

在 Torch CPU 合成算术示例中，先固定训练为 20 步，比较回放占比 50% 和 20%。两个随机种子下，验证集 pass@1 的配对差值都为正。随后把训练改为 19 步，候选比例设为 10% 和 50%，基线仍是 20%。

| 选择方式 | 优先比较的候选 | 依据 |
| --- | ---: | --- |
| 从空白记录开始 | 10% | 按默认顺序探索未试比例 |
| 读取旧实验 | 50% | 原协议中两个随机种子的对照均达到门槛 |

表里比较的是计划。实际复验时，控制器先在新协议下跑同一随机种子的基线，再跑候选。seed 42 上，50% 相对 20% 的 dev pass@1 低了 **1.25 个百分点**。系统将这次预测记录为 `prediction_matched=false`。

## 为什么不能沿用旧基线

配对比较先核对初始权重、数据、生成轨迹和实际训练与采样预算。如果两个配比最终混入的历史样本比例相同，也排除这对实验。比较对象是当轮候选模型，直接读历史最佳分数可能掩盖一次失败的更新。

这个反例只说明原预测在这次复验中没有兑现。19 步目前只有一个种子的记录。要判断记忆能否节约搜索预算，可以让两种策略从相同目标条件出发，分别跑完等预算搜索，记录第一次达到门槛前花掉的训练和采样 token，再在冻结方案后做独立盲测。这项比较尚未完成。

[查看训练框架]({{ '/portfolio/training-experiment-framework/' | relative_url }}) · [CPU 实验记录与命令](https://github.com/Ben3892/nano_model_experiment_framework/pull/5) · [配对与预测逻辑](https://github.com/Ben3892/nano_model_experiment_framework/blob/368c3ca6a6253241a4e9fb08009fa9bad4837e97/src/research/memory.py)
