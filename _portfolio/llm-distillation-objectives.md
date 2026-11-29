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

我负责裁剪后 MoE 模型的离线蒸馏与训练目标消融。对同一个学生模型，纯蒸馏在 PIQA 上得分更高，纯 NTP 在数学多次采样上更强。我最终采用了按训练样本的领域分配目标：**通用数据学习教师的下一 token 分布（Forward KL），数学和代码学习语料中的实际 token（NTP）。**

![五组配置的 AIME 2024 Pass@128：纯蒸馏 10.00%，熵阈值 0.1 为 10.00%，熵阈值 0.5 为 13.33%，纯 NTP 为 23.33%，按领域为 33.33%。](../../images/distillation-aime24-routing.svg)

五组均从同一 24B 总参数、4.5B 激活参数的学生 checkpoint 续训 100B tokens，保持训练数据配比与评测采样协议一致。图中报告的是给每题 128 次采样机会的 Pass@128。[论文表 11、15](https://github.com/Ben3892/domain_routing_distillation/blob/383ff67d1ebba8e351776b2247f0f607bb0360b5/Let_the_Data_Decide.pdf)

## 哪个实验改变了训练方案？

我先检查教师对每个 token 有多确定：教师熵低时用 NTP，熵高时用蒸馏。两档阈值在 AIME 2024 上都落后于纯 NTP。一个关键局限是，教师可以很自信地预测另一个 token；只看熵，看不出它给语料中的实际 token 分配了多少概率。

按领域分配后，每条序列只使用一种目标。论文实验把 General、Math、Code 按 33 / 40 / 27 混合，各域单独 packing；General 使用 Top-256、温度 1 的教师分布，Math 和 Code 使用 NTP。下面三项评测说明了为什么要分任务读结果。

| 评测（%） | 纯 NTP | 纯蒸馏 | 按领域 |
| --- | ---: | ---: | ---: |
| PIQA | 79.16 | **80.63** | 80.36 |
| MBPP | 53.00 | 54.80 | **58.40** |
| MATH-500 Pass@128 | **84.40** | 63.00 | 83.20 |

按领域训练在 MBPP 上超过两组基线；在 MATH-500 上，相比纯蒸馏追回 20.20 个百分点，仍比纯 NTP 低 1.20 个百分点。PIQA 则接近纯蒸馏。这样的取舍支持在同一个模型里保留两种监督信号。[论文表 10–11](https://github.com/Ben3892/domain_routing_distillation/blob/383ff67d1ebba8e351776b2247f0f607bb0360b5/Let_the_Data_Decide.pdf)

## 为什么用领域标签来选训练目标？

我们从训练语料抽取 **1B tokens**，固定教师 Top-256、温度 1。先看图 3 左栏：在通用、数学、代码三个领域，语料中实际出现的 token 都有超过 97% 能进入教师候选集。真正拉开差距的是中栏：**进入候选集以后，教师分给这个 token 多少概率？**

<a href="../../images/domain-routing/domain_routing-diagnostics.webp"><img src="../../images/domain-routing/domain_routing-diagnostics.webp" width="1680" height="492" loading="lazy" style="display:block;max-width:100%;height:auto" alt="三个域的教师 Top-256 覆盖率均高于 97%；命中后，教师给实际 token 的平均概率从通用的 49.58% 升至代码的 82.58%。"></a>

这个条件均值（CondOTMass）在通用、数学、代码上分别为 **49.58%、65.56%、82.58%**。在通用数据上，教师平均还留了约一半概率给其他候选；在代码上，概率更集中于实际出现的 token。领域标签由此提供了一条选择监督信号的线索，前面的等预算训练对照检验了这条线索是否有用。

**既然能测到每个 token 的概率，直接用它来分流会怎样？** 论文也试了 OTMass：命中时取教师给实际 token 的概率，未命中时记为 0。在 MATH-500 Pass@128 上，两档 OTMass 阈值中较好的一档达到 **74.00%**，高于纯蒸馏的 **63.00%**；按领域分流达到 **83.20%**，接近纯 NTP 的 **84.40%**。这是我们在这套训练配置下保留领域路由的直接依据。[论文 §7.2–7.3，图 3 与表 11、13](https://github.com/Ben3892/domain_routing_distillation/blob/383ff67d1ebba8e351776b2247f0f607bb0360b5/Let_the_Data_Decide.pdf)

<details>
<summary>展开两组消融：Top-k 和温度各改变了什么？</summary>

<p><strong>扩大 Top-k，更多实际 token 能进入候选集。</strong> 固定温度 1，Top-1 到 Top-256 的覆盖率从 71.57% 升至 98.76%。同时，命中后实际 token 的平均概率从 1 降至 0.6439。图 1 左上和中上两栏分别展示了这两种变化。</p>

<a href="../../images/domain-routing/topk-diagnostics.webp"><img src="../../images/domain-routing/topk-diagnostics.webp" width="1680" height="927" loading="lazy" style="display:block;max-width:100%;height:auto" alt="温度为 1 时，Top-k 从 1 增至 256，实际 token 的覆盖率从 71.57% 升至 98.76%。"></a>

<p><strong>调高温度，概率会在同一组候选之间重新分配。</strong> 固定 Top-256，从温度 0.25 调到 1，候选成员保持相同，教师分布的熵从 0.1909 升至 1.1166。图 2 显示，首选 token 分到的概率随之下降。</p>

<a href="../../images/domain-routing/temperature-diagnostics.webp"><img src="../../images/domain-routing/temperature-diagnostics.webp" width="1680" height="507" loading="lazy" style="display:block;max-width:100%;height:auto" alt="固定 Top-256，温度从 0.25 升至 1，教师分布的熵从 0.1909 升至 1.1166。"></a>

<p><a href="https://github.com/Ben3892/domain_routing_distillation/blob/383ff67d1ebba8e351776b2247f0f607bb0360b5/Let_the_Data_Decide.pdf">论文 §6.3–6.4，图 1–2</a></p>
</details>

## 从代理实验到目标模型

我搭建了离线 Forward KL 训练流程，在 T 级预训练数据上开展裁剪恢复，并比较不同领域、Top-k、温度和 LM loss 权重。裁剪后的 V1 Base 在代表性评测上保留教师约 92% 的能力，数学为 85%，代码为 88%。这些是裁剪后的起点；上图单独比较后续训练目标。

领域路由在代理实验和目标模型上都做了验证。我还在 **1B 代理模型**上把温度、Top-k、LM loss 权重和数据领域各取四档，共做 256 组实验，用 MLP、LightGBM 和 XGBoost 拟合固定 token 预算下的 validation loss。代理实验中，Math/Code 使用 Top-k=4、温度 1 的配置进一步优于硬路由；这组配置仍待目标模型验证。

[公开实现](https://github.com/Ben3892/domain_routing_distillation) · [实验配置与评测协议](https://github.com/Ben3892/domain_routing_distillation/blob/383ff67d1ebba8e351776b2247f0f607bb0360b5/projects/README.md) · [代理模型超参数预测](https://github.com/Ben3892/domain_routing_distillation/blob/383ff67d1ebba8e351776b2247f0f607bb0360b5/hyper_parameter_predict/README.md)

## 相关研究与公式

本项目从训练目标、蒸馏配置和数据选择三个维度梳理现有方法，并据此确定实验优先级。

### 训练目标

- **[MiniLLM: On-Policy Distillation of Large Language Models](https://arxiv.org/abs/2306.08543)** 使用 Reverse KL 进行生成式语言模型蒸馏：以 Student 的 On-policy 轨迹为核心，并通过 Teacher-mixed Sampling 改善采样稳定性，再由 Teacher 在同一轨迹上提供分布监督。这表明蒸馏目标与训练数据的采样分布需要联合设计。
- **[ABKD: Pursuing a Proper Allocation of the Probability Mass in Knowledge Distillation via α-β-Divergence](https://arxiv.org/abs/2505.04560)** 通过 α-β Divergence 在 Forward KL 与 Reverse KL 的概率质量分配特性之间进行连续调节，扩展了损失函数的设计空间，但也额外引入了需要搜索的超参数。
- **Jensen–Shannon Divergence（JSD）** 以 Teacher 和 Student 输出概率分布的混合分布为中介，以对称且有界的方式度量两者差异。它提供了 KL 方向之外的候选目标，但其性质本身并不能保证缓解 Teacher–Student Capacity Gap，仍需通过规模化实验验证。
- **[Sparse Logit Sampling: Accelerating Knowledge Distillation in LLMs](https://arxiv.org/abs/2503.16870)** 通过重要性采样构造 Teacher 分布的无偏梯度估计，在尽量保留蒸馏信号的同时，降低离线 Logits 的存储与训练成本。

#### 公式分析：KL 方向

令 \\(x\\) 表示某个 Token 之前的上下文，\\(\mathcal{V}\\) 表示词表，\\(p_T(v\mid x)\\) 和 \\(p_S(v\mid x)\\) 分别表示 Teacher 与 Student 对下一个 Token \\(v\\) 的概率分布。在固定上下文上，两种 Token-level KL 目标可写为：

$$
\mathcal{L}_{\mathrm{FKL}}(x)
= \sum_{v\in\mathcal{V}} p_T(v\mid x)
\log\frac{p_T(v\mid x)}{p_S(v\mid x)}
$$

$$
\mathcal{L}_{\mathrm{RKL}}(x)
= \sum_{v\in\mathcal{V}} p_S(v\mid x)
\log\frac{p_S(v\mid x)}{p_T(v\mid x)}
$$

两者的差异不只是书写顺序：Forward KL 在 Teacher 分布下取期望，更强调覆盖 Teacher 认为重要的概率质量；Reverse KL 在 Student 分布下取期望，更聚焦于 Student 实际访问的高概率区域。上式描述的是固定上下文上的分布差异；在 MiniLLM 的 On-policy 设定中，这些上下文主要来自 Student 轨迹，实际优化还采用 Teacher-mixed Sampling。这也说明了为什么需要同时考察损失方向、采样分布与不同数据域上的能力收益。

#### 公式分析：JSD 的对称中介

令 Teacher 与 Student 的混合分布为：

$$
m(v\mid x)
=
\frac{1}{2}
\left[p_T(v\mid x)+p_S(v\mid x)\right].
$$

JSD 定义为：

$$
\mathcal{L}_{\mathrm{JSD}}(x)
=
\frac{1}{2}D_{\mathrm{KL}}\!\left(p_T\parallel m\right)
+
\frac{1}{2}D_{\mathrm{KL}}\!\left(p_S\parallel m\right).
$$

JSD 对 Teacher 与 Student 是对称的；使用自然对数时，其目标值满足 \\(0\leq\mathcal{L}_{\mathrm{JSD}}\leq\log 2\\)，并且在两侧分布支持集不完全重合时仍保持有限。它因此适合作为 Forward KL 与 Reverse KL 之外对称且有界的候选对照，但“对称、有界”并不等于一定更易优化：当两个分布相距很远时，JSD 可能接近上界并减弱有效梯度。ABKD 则进一步使用 \\(\alpha\\) 与 \\(\beta\\) 连续控制概率质量更新的偏好；相较之下，本项目优先验证超参数更少、规模化成本更清晰的 Forward KL、NTP 及二者的组合方式，并将 JSD 保留为候选扩展。

这些工作共同扩展了蒸馏目标的设计空间。综合考虑训练稳定性、超参数数量和规模化成本后，本项目优先验证 Forward KL、NTP 及二者的组合方式。

### 蒸馏配置

- **[Pre-training Distillation for Large Language Models: A Design Space Exploration](https://arxiv.org/abs/2410.16215)** 系统考察了 Logits 处理、损失函数、Scaling Law 以及离线/在线 Logits 等设计维度，为本项目利用代理模型搜索 Top-k、Temperature 和 Loss Weight 等配置提供了方法参考。
- **[Distilled Pretraining: A Modern Lens of Data, In-Context Learning and Test-Time Scaling](https://arxiv.org/abs/2509.01649)** 分析了蒸馏对 Pass@k、Test-time Scaling 和 In-context Learning 的影响，并尝试在 Teacher 输出的低熵 Token 上关闭蒸馏损失、回退到 NTP 监督。该 Token Routing 方案直接构成了本项目细粒度路由实验的对照方向。

#### 公式分析：Top-k、Temperature 与 Loss Weight

令 \\(z_T(v\mid x)\\) 表示 Teacher Logit，Temperature 为 \\(\tau>0\\)，则处理后的 Teacher 分布为：

$$
p_T^{(\tau)}(v\mid x)
=
\frac{\exp\!\left(z_T(v\mid x)/\tau\right)}
{\sum_{u\in\mathcal{V}}\exp\!\left(z_T(u\mid x)/\tau\right)}.
$$

若 \\(S_k(x)\\) 表示 Teacher Logit 最大的 \\(k\\) 个 Token，其中 \\(1\leq k\leq|\mathcal{V}|\\)，Top-k 截断后的 Teacher 分布可写为：

$$
\widetilde p_T^{(\tau,k)}(v\mid x)
=
\frac{
\mathbf{1}[v\in S_k(x)]p_T^{(\tau)}(v\mid x)
}{
\sum_{u\in S_k(x)}p_T^{(\tau)}(u\mid x)
}.
$$

按照所引设计空间论文只处理 Teacher Logits 的约定，对应的混合目标可统一写成：

$$
\mathcal{L}_{\gamma,\tau,k}
=
(1-\gamma)\mathcal{L}_{\mathrm{NTP}}
+
\gamma D_{\mathrm{KL}}\!\left(
\widetilde p_T^{(\tau,k)}
\parallel p_S
\right).
$$

其中 \\(\gamma\in[0,1]\\)。三个参数作用在不同层面：\\(k\\) 决定保留的 Teacher Token 数量以及离线 Logits 的存储成本，并间接决定保留的概率质量；\\(\tau\\) 决定 Teacher 分布的平滑程度；\\(\gamma\\) 决定硬标签与软分布监督的相对权重。它们共同改变 Student 实际接收到的梯度，而不是彼此独立的数值旋钮。本项目针对 Top-k、Temperature 与 Loss Weight 的代理实验，本质上是在搜索上述目标的不同实例。

#### 公式分析：基于 Teacher Entropy 的 Token Routing

对位置 \\(t\\) 的上下文 \\(c_t=(x,y_{<t})\\)，Teacher Entropy 为：

$$
H_T(c_t)
=
-\sum_{v\in\mathcal{V}}
p_T(v\mid c_t)\log p_T(v\mid c_t).
$$

令 \\(h_q\\) 表示当前序列中最低 \\(q\%\\) Teacher Entropy 对应的分位点，其中 \\(q\in[0,100]\\)，并定义蒸馏开关：

$$
r_t
=
\mathbf{1}\!\left[H_T(c_t)>h_q\right].
$$

《Distilled Pretraining》中的路由可以抽象为：

$$
\mathcal{L}_{\mathrm{token\text{-}route}}
=
\frac{1}{n}\sum_{t=1}^{n}
\left[
(1-\gamma)\ell_{\mathrm{NTP},t}
+
\gamma r_t\ell_{\mathrm{FKL},t}
\right].
$$

其中 \\(\ell_{\mathrm{NTP},t}=-\log p_S(y_t\mid c_t)\\)，\\(\ell_{\mathrm{FKL},t}=D_{\mathrm{KL}}(p_T(\cdot\mid c_t)\parallel p_S(\cdot\mid c_t))\\)，\\(\gamma\in[0,1]\\)。这里 NTP 监督保留在所有位置，最低熵的一部分 Token 只关闭蒸馏项；论文实验使用了每条序列中最低熵的 15% Token。

相比之下，本项目还测试了更强的硬路由——低熵位置只用 NTP、高熵位置只用 Forward KL——但没有恢复 NTP 在 Math/Code 上的优势。在本项目的模型、数据和阈值设置下，该结果表明 Teacher Entropy 单独作为路由信号不足以恢复 NTP 在 Math/Code 上的优势；这促使我们进一步考察领域级目标选择。

### 数据选择

- **[MiniPLM: Knowledge Distillation for Pre-Training Language Models](https://arxiv.org/abs/2410.17215)** 使用 Teacher 与小型 Reference Model 对完整序列的概率差异进行 Difference Sampling：上采样 Teacher 更偏好、但 Reference Model 认为较难的数据，下采样常见易学模式，并剔除噪声样本。这表明除了损失函数，数据分布本身也可以作为蒸馏优化的控制轴。

#### 公式分析：Difference Sampling

对固定长度序列 \\(\mathbf{x}=(x_1,\ldots,x_n)\\)，令 \\(p_R\\) 表示小型 Reference Model 的分布。MiniPLM 使用 Teacher 与 Reference Model 的序列级对数似然差作为数据得分：

$$
\begin{aligned}
s(\mathbf{x})
&=
\log\frac{p_T(\mathbf{x})}{p_R(\mathbf{x})}\\
&=
\sum_{t=1}^{n}
\left[
\log p_T(x_t\mid x_{<t})
-
\log p_R(x_t\mid x_{<t})
\right].
\end{aligned}
$$

先排除用于训练 Reference Model 的语料，剩余样本构成候选集：

$$
\mathcal{D}_{\mathrm{cand}}
=
\mathcal{D}\setminus\mathcal{D}_{\mathrm{ref}}.
$$

随后按照上述得分从高到低排列，并保留预定数量的样本。Difference Sampling 得到：

$$
\mathcal{D}'
=
\left\{
\mathbf{x}\in\mathcal{D}_{\mathrm{cand}}
\;\middle|\;
\operatorname{rank}_s(\mathbf{x})\leq K_{\mathrm{data}}
\right\}.
$$

按照 MiniPLM 的建模假设，较高的 \\(s(\mathbf{x})\\) 表示 Teacher 对该序列的建模明显优于小型 Reference Model，因此样本更可能包含“小模型尚未掌握、但大模型能够解释”的模式。Difference Sampling 与本项目的领域级路由作用在两个互补的控制轴上：前者决定“训练什么数据”，后者决定“在给定数据上使用什么监督”。如果候选序列长度不同，则还需要显式说明是否使用长度归一化得分，避免序列长度主导排序。

基于上述调研，本项目依次验证了蒸馏超参数、Token 级路由信号与数据域级目标选择，并重点考察不同方案能否从代理实验稳定扩展到目标模型。

### 与本项目的联系：领域级目标路由

令 \\(d(x)\\) 表示样本所属领域，\\(y=(y_1,\ldots,y_n)\\) 表示目标 Token 序列，\\(c_t=(x,y_{<t})\\) 表示位置 \\(t\\) 的上下文。为与序列级 NTP 保持一致，Forward KL 也按有效 Token 数取平均：

$$
\mathcal{L}_{\mathrm{FKL}}(x,y)
=
\frac{1}{n}\sum_{t=1}^{n}
\sum_{v\in\mathcal{V}}
p_T(v\mid c_t)
\log\frac{p_T(v\mid c_t)}{p_S(v\mid c_t)}.
$$

NTP 损失定义为：

$$
\mathcal{L}_{\mathrm{NTP}}(x,y)
= -\frac{1}{n}\sum_{t=1}^{n}
\log p_S\!\left(y_t\mid x,y_{<t}\right)
$$

在 Forward KL 与 NTP 均按有效 Token 数取平均的约定下，领域级训练目标可统一表示为：

$$
\mathcal{L}(x,y)
= \lambda_{d(x)}\mathcal{L}_{\mathrm{FKL}}(x,y)
+ \left(1-\lambda_{d(x)}\right)\mathcal{L}_{\mathrm{NTP}}(x,y),
\qquad \lambda_d\in\{0,1\}
$$

其中 \\(\lambda_d\\) 是领域 \\(d\\) 的固定目标开关，而不是由模型动态学习的路由权重。在当前实验中，General/STEM 使用 \\(\lambda_d=1\\)，Math/Code 使用 \\(\lambda_d=0\\)。该形式化直接表达了“按数据域路由监督目标”的核心思路。

## 思考
- 领域条件目标也可以从不同训练目标学习速度不一致的角度理解，后续可结合 GradNorm 等工作继续分析。

- Teacher Logits 可以视为比 One-hot Label 更密集的训练信号。

> 公开页面仅展示可对外说明的方法与结果，具体模型和内部实验配置已省略。

## 开源实现与复现范围

[domain_routing_distillation](https://github.com/Ben3892/domain_routing_distillation) 已于 **2026-11-26** 合并 [实验启动器、matched controls 与论文实验协议](https://github.com/Ben3892/domain_routing_distillation/pull/1)。公开配置覆盖 LM、KD、领域路由、匹配 KD 预算的混合/随机对照，以及 Top-k、温度、OTMass 与 Entropy 路由设置。

CPU 合成 smoke 用于检查目标与路由行为。完整 GPU 复现仍需训练数据、teacher 缓存、checkpoint、评测 harness 与后端接入；入口、控制变量及 CPU/Megatron 温度实现的差异见 [实验指南](https://github.com/Ben3892/domain_routing_distillation/blob/main/projects/README.md)。
