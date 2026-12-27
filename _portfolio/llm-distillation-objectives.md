---
title: "大模型蒸馏目标设计与规模化验证"
collection: portfolio
permalink: /portfolio/llm-distillation-objectives/
published: true
order: 1
period: "2025.08 — 2026.04"
project_type: "LLM TRAINING"
role: "训练目标设计 · 实验归因"
repository_url: "https://github.com/Ben3892/domain_routing_distillation"
stack:
  - Knowledge Distillation
  - Forward KL
  - NTP
  - MoE
excerpt: "在相同的 100B token 续训预算下，通用数据用蒸馏、数学和代码用 NTP，AIME 2024 Pass@128 达到 33.33%，高于纯 NTP 的 23.33% 和纯蒸馏的 10.00%。"
author_profile: true
share: false
comments: false
read_time: false
---

## 数学和代码也该跟教师学吗？

在相同起点和训练预算下，按领域选择训练目标，将 AIME 2024 的 pass@128 从纯 NTP 的 23.33% 提高到 33.33%。单次生成的 pass@1 从 0.57% 变为 0.52%，收益集中在多次采样（数据来源：[arXiv:2607.16246v1 表 11](https://arxiv.org/html/2607.16246v1)）。

在这个持续预训练离线蒸馏研究中，同一个学生、同一批数据，换一种监督信号，优势就换了位置：PIQA 上纯蒸馏比纯 NTP 高 **1.47 个百分点**；AIME 2024 pass@128 上纯 NTP 却高出 **13.33 个百分点**。问题在于：一个模型能否在通用语料上学习教师给出的备选 token，同时在数学和代码上保留对原文的监督？

## 先固定数据，只换监督目标

三组实验从同一个 `M₃` checkpoint 热启（总参数 24B，每个 token 激活 4.5B），在相同的 100B tokens 上续训。参考 [Sheared LLaMA](https://arxiv.org/abs/2310.06694) 的结构化剪枝与恢复思路，`M₃` 由 DeepSeek V3 Base（`M₀`，671B 总参 / 37B 激活）经三级剪枝—蒸馏阶梯（`M₁` 128B/19B → `M₂` 59B/10B → `M₃` 24B/4.5B）逐级构建，以保留大模型行为先验。纯 NTP 预测语料中实际出现的下一个 token；纯蒸馏用 Forward KL 拟合 DeepSeek V3.1 Base 的 Top-256 分布，温度为 1。第三组在样本进入训练前按领域选目标，各域分别 packing，每条序列只用一种监督。完整实验设定与主表见共同第一作者（排第 1）预印本 [Let the Data Decide（arXiv:2607.16246v1）](https://arxiv.org/html/2607.16246v1)（[论文摘要]({{ '/publication/let-the-data-decide/' | relative_url }})）。

<figure style="display:block">
  <img src="../../images/domain-routing/training-allocation.svg" loading="lazy" style="display:block;max-width:100%;height:auto" alt="按相同的通用 33%、数学 40%、代码 27% 配比训练。纯 NTP 和纯蒸馏各自覆盖所有领域；领域路由只在通用域使用蒸馏。">
  <figcaption>图 1：三组受控续训的数据配比与目标分配示意（图源：作者按 arXiv:2607.16246v1 实验设定绘制）。</figcaption>
</figure>

图中的 **33 / 40 / 27 是三组续训共用的数据配比**。构建初始模型时用过的 50 / 30 / 20 属于更早的裁剪恢复阶段。续训固定全局 batch size 5760、序列长度 4096、学习率 5×10⁻⁵。

## 为什么用领域标签来选训练目标？

我们从训练语料抽取 **1B tokens**，固定教师 Top-256、温度 1。先看下图左栏：在通用、数学、代码三个领域，语料中实际出现的 token 都有超过 97% 能进入教师候选集。真正拉开差距的是中栏：**进入候选集以后，教师分给这个 token 多少概率？**

<figure style="display:block">
  <a href="../../images/domain-routing/domain_routing-diagnostics.webp"><img src="../../images/domain-routing/domain_routing-diagnostics.webp" width="1680" height="492" loading="lazy" style="display:block;max-width:100%;height:auto" alt="三个域的教师 Top-256 覆盖率均高于 97%；命中后，教师给实际 token 的平均概率从通用的 49.58% 升至代码的 82.58%。"></a>
  <figcaption>图 2：1B tokens 抽样下通用、数学与代码三域的教师 Top-256 覆盖率与 CondOTMass（图源：论文 arXiv:2607.16246v1）。</figcaption>
</figure>

这个条件均值（CondOTMass）在通用、数学、代码上分别为 **49.58%、65.56%、82.58%**。在通用数据上，教师平均还留了约一半概率给其他候选；在代码上，概率更集中于实际出现的 token。这说明领域标签能区分教师如何分配概率。仅凭分布差异，还推不出哪个训练目标的下游得分会更高。

## 更细的 token 路由能取代领域标签吗？

论文进一步比较了两类逐 token 信号。**教师熵**衡量教师对候选的预测有多集中；教师可能对一个与原文不同的 token 很自信。**OTMass** 直接读取教师给原文 token 的概率，原文 token 落在 Top-256 之外时记为零。实际训练中，高熵位置走蒸馏，低熵位置用 NTP。按 OTMass 分流时，低于阈值的位置走蒸馏，其余位置用 NTP；两组阈值分别为 0.3678 和 0.9876。

<figure style="display:block">
  <img src="../../images/distillation-aime24-routing.svg" loading="lazy" style="display:block;max-width:100%;height:auto" alt="五组配置的 AIME 2024 Pass@128：纯蒸馏 10.00%，熵阈值 0.1 为 10.00%，熵阈值 0.5 为 13.33%，纯 NTP 为 23.33%，按领域为 33.33%。">
  <figcaption>图 3：不同路由策略的 AIME 2024 pass@128 对比（图源：作者依据 arXiv:2607.16246v1 表 11、表 13、表 15 绘制）。</figcaption>
</figure>

在 AIME 2024 上，两个熵阈值（0.1、0.5）的 Pass@128 分别为 10.00% 和 13.33%，领域路由为 33.33%。换一个任务看，MATH-500 Pass@128 上较好的 OTMass 阈值得到 **74.00%**，比纯蒸馏的 **63.00%** 有恢复，仍低于领域路由的 **83.20%** 和纯 NTP 的 **84.40%**。这些对照支持在这套配置里采用领域标签。

MATH-500 的纯蒸馏基线有两处不同的记录：初始单目标比较为 68.40%，路由比较为 63.00%。这里沿用后一组的基线，差异原因仍需核对原始评测记录。

### 只生成一次，路由还有优势吗？

<figure style="display:block">
  <img src="../../images/interview/routing.svg" loading="lazy" style="display:block;max-width:100%;height:auto" alt="AIME 2024 的 pass@1 和 pass@128。对比纯 NTP，领域路由的报告值分别低 0.05 和高 10.00 个百分点。">
  <figcaption>图 4：AIME 2024 pass@1 与 pass@128 排序对比（图源：作者依据 arXiv:2607.16246v1 表 11 绘制）。</figcaption>
</figure>

同一套 zero-shot 解码参数下（Top-k=50、Top-p=0.95、温度 1），纯 NTP 和领域路由的 pass@1 分别为 **0.57% 和 0.52%**；到 pass@128，分别为 **23.33% 和 33.33%**。这组实验支持为多次采样的可解覆盖选择领域路由。若系统只返回一次生成，还应单独依据 pass@1 决策。pass@128 衡量多次尝试中至少出现一次正确答案的机会，实际部署还要考虑如何挑出它。

## 这项选择在哪些任务上付出了代价？

下图列出全部 13 项常规评测。每项都用领域路由对比该任务上较强的单目标。这个参照允许每项评测单独挑模型，比固定选择一个纯蒸馏或纯 NTP 模型更苛刻。

<figure style="display:block">
  <img src="../../images/domain-routing/benchmark-tradeoffs.svg" loading="lazy" style="display:block;max-width:100%;height:auto" alt="13 项常规评测相对逐项较强基线的差值：4 项更高、1 项持平、8 项更低。MBPP 加 3.60 个百分点，RACE 减 1.91。">
  <figcaption>图 5：13 项常规评测中领域路由相对逐项较强单目标基线的差值（图源：作者依据 arXiv:2607.16246v1 表 10 绘制）。</figcaption>
</figure>

最明显的收益在 MBPP（3-shot Pass@1）：领域路由 58.40%，纯蒸馏 54.80%，纯 NTP 53.00%。最大的代价在 RACE（5-shot 准确率）：领域路由 44.98%，两组基线分别为 45.74% 和 46.89%。每项取三次评测的均值。有些差距小于 0.2 个百分点，图中按报告值保留两位小数。

这组结果支持采用领域路由来兼顾通用能力和多次采样推理。还有一个需要单独验证的问题：按配比算，领域路由约有 33% 的 token 用蒸馏。收益有多少来自蒸馏占比本身，又有多少来自恰好把这部分预算放在通用域？公开仓库提供了相同全局 KD 权重的混合目标，以及匹配 KD token 数的随机路由配置。这两组配置还缺目标模型的实测结果。[匹配对照配置](https://github.com/Ben3892/domain_routing_distillation/blob/c66fc42235b32a24fba19b92c1fa4219d144a367/projects/README.md)

<details>
<summary>展开两组消融：Top-k 和温度各改变了什么？</summary>

<p><strong>扩大 Top-k，更多实际 token 能进入候选集。</strong> 固定温度 1，Top-1 到 Top-256 的覆盖率从 71.57% 升至 98.76%。同时，命中后实际 token 的平均概率从 1 降至 0.6439。下图第一行左侧是覆盖率，中间是实际 token 分到的概率。</p>

<figure style="display:block">
  <a href="../../images/domain-routing/topk-diagnostics.webp"><img src="../../images/domain-routing/topk-diagnostics.webp" width="1680" height="927" loading="lazy" style="display:block;max-width:100%;height:auto" alt="温度为 1 时，Top-k 从 1 增至 256，实际 token 的覆盖率从 71.57% 升至 98.76%。"></a>
  <figcaption>图源：论文 arXiv:2607.16246v1（Top-k 截断规模消融诊断）。</figcaption>
</figure>

<p><strong>调高温度，概率会在同一组候选之间重新分配。</strong> 固定 Top-256，从温度 0.25 调到 1，候选成员保持相同，教师分布的熵从 0.1909 升至 1.1166。下图中栏给出了首选 token 分到的概率，右栏给出了熵。</p>

<figure style="display:block">
  <a href="../../images/domain-routing/temperature-diagnostics.webp"><img src="../../images/domain-routing/temperature-diagnostics.webp" width="1680" height="507" loading="lazy" style="display:block;max-width:100%;height:auto" alt="固定 Top-256，温度从 0.25 升至 1，教师分布的熵从 0.1909 升至 1.1166。"></a>
  <figcaption>图源：论文 arXiv:2607.16246v1（温度缩放消融诊断）。</figcaption>
</figure>

</details>

## 从公开论文实验到开源脚本边界

在共同第一作者（排第 1）预印本 [arXiv:2607.16246v1](https://arxiv.org/html/2607.16246v1) 的研究工作中，团队围绕三级剪枝—蒸馏阶梯（`M₀ → M₁ → M₂ → M₃`）构建受控起点，在 1B tokens 语料抽样上完成分布诊断（§7.2），并在 `M₃` 上以 100B tokens 等预算对照不同训练目标、Top-k 与温度配置（此处按公开论文署名呈现研究结果，不超出署名拆分个人独立分工）。

区分论文已验证主线与开源仓库补充脚本：领域路由主线已在论文的 `M₃` 目标模型（100B tokens）上完成受控续训对照；公开仓库 [hyper_parameter_predict](https://github.com/Ben3892/domain_routing_distillation/blob/c66fc42235b32a24fba19b92c1fa4219d144a367/hyper_parameter_predict/README.md) 参考 [RegMix](https://arxiv.org/abs/2407.01492) 的回归建模思路，随附了面向温度、Top-k、LM loss 权重与数据领域的超参回归脚本与合成示例，目前仅通过 CPU 合成 smoke 与超参回归单测（注：论文 §7.2 的 1B tokens 属于诊断语料抽样量，不代表独立代理模型参数规模）。仓库中的回归配置与全局混合/随机路由 matched controls 均尚未在目标模型上实测。

[预印本 arXiv:2607.16246v1](https://arxiv.org/html/2607.16246v1) · [论文摘要页]({{ '/publication/let-the-data-decide/' | relative_url }}) · [公开实现](https://github.com/Ben3892/domain_routing_distillation) · [实验配置与评测协议](https://github.com/Ben3892/domain_routing_distillation/blob/c66fc42235b32a24fba19b92c1fa4219d144a367/projects/README.md) · [超参回归脚本](https://github.com/Ben3892/domain_routing_distillation/blob/c66fc42235b32a24fba19b92c1fa4219d144a367/hyper_parameter_predict/README.md)

## 训练时，每个 token 到底学什么？

直觉上，Top-k 截断规模 `k` 决定的是**覆盖率与尖锐度之间的权衡**——`k` 越大，真实 token 越不容易被截断掉，但概率质量也会被尾部候选稀释；而温度 `τ` 在不改变 Top-k 候选成员的前提下，独立调节**支持集内部的概率平滑程度**。下面从教师分布构造与学生 logit 梯度差把这一机制写清楚。

### 先构造教师目标

给定上文 x，教师会给词表中每个候选 token 一个 logit。把分数最高的 k 个候选记为 Sₖ(x)。**k 可以取 1 到词表大小之间的整数。** 对保留的候选，用温度 τ 缩放 logit 并重新归一化；集合外的 token 概率为零。记第 v 个候选的教师 logit 为 zᵥ，得到的目标分布为 q。

<div markdown="0" style="overflow-x:auto;padding:0.35em 0">
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><mi>q</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>v</mi><mo>∣</mo><mi>x</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>=</mo><mrow><mo stretchy="true" form="prefix">{</mo><mtable><mtr><mtd columnalign="left" style="text-align: left"><mfrac displaystyle="true"><mrow><mo>exp</mo><mrow><mo stretchy="true" form="prefix">(</mo><msub><mi>z</mi><mi>v</mi></msub><mi>/</mi><mi>τ</mi><mo stretchy="true" form="postfix">)</mo></mrow></mrow><mrow><munder><mo>∑</mo><mrow><mi>u</mi><mo>∈</mo><msub><mi>S</mi><mi>k</mi></msub><mrow><mo stretchy="true" form="prefix">(</mo><mi>x</mi><mo stretchy="true" form="postfix">)</mo></mrow></mrow></munder><mo>exp</mo><mrow><mo stretchy="true" form="prefix">(</mo><msub><mi>z</mi><mi>u</mi></msub><mi>/</mi><mi>τ</mi><mo stretchy="true" form="postfix">)</mo></mrow></mrow></mfrac><mo>,</mo></mtd><mtd columnalign="left" style="text-align: left"><mi>v</mi><mo>∈</mo><msub><mi>S</mi><mi>k</mi></msub><mrow><mo stretchy="true" form="prefix">(</mo><mi>x</mi><mo stretchy="true" form="postfix">)</mo></mrow></mtd></mtr><mtr><mtd columnalign="left" style="text-align: left"><mn>0</mn><mo>,</mo></mtd><mtd columnalign="left" style="text-align: left"><mi>v</mi><mo>∉</mo><msub><mi>S</mi><mi>k</mi></msub><mrow><mo stretchy="true" form="prefix">(</mo><mi>x</mi><mo stretchy="true" form="postfix">)</mo></mrow></mtd></mtr></mtable></mrow></mrow></semantics></math>
</div>

固定正温度、增大 k 会纳入更多候选。固定 k、降低温度会把更多概率分给靠前的候选。特别地，k = 1 时只有教师首选 token 留下；如果教师首选和语料中实际出现的 token 不同，这个硬标签与 NTP 使用的标签就不同。

### 同一段上文，两种梯度

设实际出现的下一个 token 为 y，学生给它的概率为 pₛ(y∣x)。NTP 的单位置损失只读取这个概率。Forward KL 则比较教师目标 q 和学生在完整词表上的分布 pₛ，按教师概率给各个候选加权。

<div markdown="0" style="overflow-x:auto;padding:0.35em 0">
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><msub><mo>ℓ</mo><mrow><mi mathvariant="normal">N</mi><mi mathvariant="normal">T</mi><mi mathvariant="normal">P</mi></mrow></msub><mo>=</mo><mi>−</mi><mo>log</mo><msub><mi>p</mi><mi>S</mi></msub><mrow><mo stretchy="true" form="prefix">(</mo><mi>y</mi><mo>∣</mo><mi>x</mi><mo stretchy="true" form="postfix">)</mo></mrow></mrow></semantics></math>
</div>

<div markdown="0" style="overflow-x:auto;padding:0.35em 0">
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><msub><mo>ℓ</mo><mrow><mi mathvariant="normal">K</mi><mi mathvariant="normal">D</mi></mrow></msub><mo>=</mo><munder><mo>∑</mo><mrow><mi>v</mi><mo>∈</mo><msub><mi>S</mi><mi>k</mi></msub><mrow><mo stretchy="true" form="prefix">(</mo><mi>x</mi><mo stretchy="true" form="postfix">)</mo></mrow></mrow></munder><mi>q</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>v</mi><mo>∣</mo><mi>x</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>log</mo><mfrac><mrow><mi>q</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>v</mi><mo>∣</mo><mi>x</mi><mo stretchy="true" form="postfix">)</mo></mrow></mrow><mrow><msub><mi>p</mi><mi>S</mi></msub><mrow><mo stretchy="true" form="prefix">(</mo><mi>v</mi><mo>∣</mo><mi>x</mi><mo stretchy="true" form="postfix">)</mo></mrow></mrow></mfrac></mrow></semantics></math>
</div>

从学生的同一个 logit 出发，把两种损失的梯度相减，学生自己的预测项会抵消：

<div markdown="0" style="overflow-x:auto;padding:0.35em 0">
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><mfrac><mrow><mi>∂</mi><msub><mo>ℓ</mo><mrow><mi mathvariant="normal">K</mi><mi mathvariant="normal">D</mi></mrow></msub></mrow><mrow><mi>∂</mi><msubsup><mi>z</mi><mi>v</mi><mi>S</mi></msubsup></mrow></mfrac><mo>−</mo><mfrac><mrow><mi>∂</mi><msub><mo>ℓ</mo><mrow><mi mathvariant="normal">N</mi><mi mathvariant="normal">T</mi><mi mathvariant="normal">P</mi></mrow></msub></mrow><mrow><mi>∂</mi><msubsup><mi>z</mi><mi>v</mi><mi>S</mi></msubsup></mrow></mfrac><mo>=</mo><mn>𝟏</mn><mrow><mo stretchy="true" form="prefix">[</mo><mi>v</mi><mo>=</mo><mi>y</mi><mo stretchy="true" form="postfix">]</mo></mrow><mo>−</mo><mi>q</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>v</mi><mo>∣</mo><mi>x</mi><mo stretchy="true" form="postfix">)</mo></mrow></mrow></semantics></math>
</div>

例如，假设原文 token 的教师概率是 0.8，学生概率是 0.6。这个 token 的 NTP 梯度是 −0.4，KD 梯度是 −0.2，梯度下降都会提高它的 logit。如果它落在教师 Top-k 之外，KD 梯度就变成 +0.6，此时两种更新方向相反。OTMass 读取的正是这个决定梯度差的教师概率。

### 把监督信号分给哪些位置

在每个位置，OTMass 等于 q(y∣x)。教师熵则把整个候选集的概率都计入：

<div markdown="0" style="overflow-x:auto;padding:0.35em 0">
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><mi>H</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>q</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>=</mo><mi>−</mi><munder><mo>∑</mo><mrow><mi>v</mi><mo>∈</mo><msub><mi>S</mi><mi>k</mi></msub><mrow><mo stretchy="true" form="prefix">(</mo><mi>x</mi><mo stretchy="true" form="postfix">)</mo></mrow></mrow></munder><mi>q</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>v</mi><mo>∣</mo><mi>x</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>log</mo><mi>q</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>v</mi><mo>∣</mo><mi>x</mi><mo stretchy="true" form="postfix">)</mo></mrow></mrow></semantics></math>
</div>

两个位置可以有完全相同的教师分布和熵，但语料中接续的 token 不同，它们的 OTMass 就可能相差很大。这解释了为什么两个逐 token 对照值得分开跑。

领域路由只需为每个数据域选一个开关 λ。通用域取 1，数学和代码域取 0，各序列的损失对有效训练 token 取平均：

<div markdown="0" style="overflow-x:auto;padding:0.35em 0">
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><msub><mo>ℓ</mo><mi>d</mi></msub><mo>=</mo><msub><mi>λ</mi><mi>d</mi></msub><mspace width="0.167em"></mspace><msub><mo>ℓ</mo><mrow><mi mathvariant="normal">K</mi><mi mathvariant="normal">D</mi></mrow></msub><mo>+</mo><mrow><mo stretchy="true" form="prefix">(</mo><mn>1</mn><mo>−</mo><msub><mi>λ</mi><mi>d</mi></msub><mo stretchy="true" form="postfix">)</mo></mrow><mspace width="0.167em"></mspace><msub><mo>ℓ</mo><mrow><mi mathvariant="normal">N</mi><mi mathvariant="normal">T</mi><mi mathvariant="normal">P</mi></mrow></msub></mrow></semantics></math>
</div>

如果把所有域的 λ 都固定成同一个介于 0 和 1 之间的值，就得到全局混合目标。这也是检验“收益是否来自蒸馏总权重”的一个直接对照。
