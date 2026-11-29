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

我负责裁剪后 MoE 模型的离线蒸馏流程和训练目标消融。同一个学生、同一批数据，换一种监督信号，优势就换了位置：PIQA 上纯蒸馏比纯 NTP 高 **1.47 个百分点**；AIME 2024 Pass@128 上纯 NTP 却高出 **13.33 个百分点**。我想知道，一个模型能否在通用语料上学习教师给出的备选 token，同时在数学和代码上保留对原文的监督？[论文表 4–5](https://github.com/Ben3892/domain_routing_distillation/blob/383ff67d1ebba8e351776b2247f0f607bb0360b5/Let_the_Data_Decide.pdf)

## 先固定数据，只换监督目标

三组实验从同一个 M₃ checkpoint 热启（总参数 24B，每个 token 激活 4.5B），在相同的 100B tokens 上续训。纯 NTP 预测语料中实际出现的下一个 token；纯蒸馏用 Forward KL 拟合 DeepSeek V3.1 Base 的 Top-256 分布，温度为 1。第三组在样本进入训练前按领域选目标，各域分别 packing，每条序列只用一种监督。

![按相同的通用 33%、数学 40%、代码 27% 配比训练。纯 NTP 和纯蒸馏各自覆盖所有领域；领域路由只在通用域使用蒸馏。](../../images/domain-routing/training-allocation.svg)

图中的 **33 / 40 / 27 是三组续训共用的数据配比**。构建初始模型时用过的 50 / 30 / 20 属于更早的裁剪恢复阶段。续训固定全局 batch size 5760、序列长度 4096、学习率 5×10⁻⁵。[论文 §4.2、§5.1、§7.1](https://github.com/Ben3892/domain_routing_distillation/blob/383ff67d1ebba8e351776b2247f0f607bb0360b5/Let_the_Data_Decide.pdf)

## 为什么用领域标签来选训练目标？

我们从训练语料抽取 **1B tokens**，固定教师 Top-256、温度 1。先看图 3 左栏：在通用、数学、代码三个领域，语料中实际出现的 token 都有超过 97% 能进入教师候选集。真正拉开差距的是中栏：**进入候选集以后，教师分给这个 token 多少概率？**

<a href="../../images/domain-routing/domain_routing-diagnostics.webp"><img src="../../images/domain-routing/domain_routing-diagnostics.webp" width="1680" height="492" loading="lazy" style="display:block;max-width:100%;height:auto" alt="三个域的教师 Top-256 覆盖率均高于 97%；命中后，教师给实际 token 的平均概率从通用的 49.58% 升至代码的 82.58%。"></a>

这个条件均值（CondOTMass）在通用、数学、代码上分别为 **49.58%、65.56%、82.58%**。在通用数据上，教师平均还留了约一半概率给其他候选；在代码上，概率更集中于实际出现的 token。这说明领域标签能区分教师如何分配概率。仅凭分布差异，还推不出哪个训练目标的下游得分会更高。[论文 §7.2，图 3](https://github.com/Ben3892/domain_routing_distillation/blob/383ff67d1ebba8e351776b2247f0f607bb0360b5/Let_the_Data_Decide.pdf)

## 更细的 token 路由能取代领域标签吗？

我比较了两类逐 token 信号。**教师熵**衡量教师对候选的预测有多集中；教师可能对一个与原文不同的 token 很自信。**OTMass** 直接读取教师给原文 token 的概率，原文 token 落在 Top-256 之外时记为零。前者检验教师的确定性，后者检验教师与这条训练数据的一致程度。

![五组配置的 AIME 2024 Pass@128：纯蒸馏 10.00%，熵阈值 0.1 为 10.00%，熵阈值 0.5 为 13.33%，纯 NTP 为 23.33%，按领域为 33.33%。](../../images/distillation-aime24-routing.svg)

在 AIME 2024 上，两个熵阈值（0.1、0.5）的 Pass@128 分别为 10.00% 和 13.33%，领域路由为 33.33%。换一个任务看，MATH-500 Pass@128 上较好的 OTMass 阈值得到 **74.00%**，比纯蒸馏的 **63.00%** 有恢复，仍低于领域路由的 **83.20%** 和纯 NTP 的 **84.40%**。这些对照支持在这套配置里采用领域标签。[论文表 11、13、15](https://github.com/Ben3892/domain_routing_distillation/blob/383ff67d1ebba8e351776b2247f0f607bb0360b5/Let_the_Data_Decide.pdf)

MATH-500 的纯蒸馏 Pass@128 在论文表 5 记为 68.40%，在路由对照表 11、13 记为 63.00%。这里采用路由对照表内的数值；两处差异的原因有待核对原始评测记录。

采样预算也会改变结论。AIME 2024 的 Pass@1 上，领域路由为 0.52%，略低于纯 NTP 的 0.57%；到 Pass@128，两者才拉开到 33.33% 和 23.33%。这里采用 zero-shot 采样，生成端固定 Top-k=50、Top-p=0.95、温度 1。[论文 §4.3、表 11](https://github.com/Ben3892/domain_routing_distillation/blob/383ff67d1ebba8e351776b2247f0f607bb0360b5/Let_the_Data_Decide.pdf)

## 这项选择在哪些任务上付出了代价？

下图覆盖论文表 10 的全部 13 项常规评测。每项都用领域路由对比该任务上较强的单目标。这个参照允许每项评测单独挑模型，比固定选择一个纯蒸馏或纯 NTP 模型更苛刻。

![13 项常规评测相对逐项较强基线的差值：4 项更高、1 项持平、8 项更低。MBPP 加 3.60 个百分点，RACE 减 1.91。](../../images/domain-routing/benchmark-tradeoffs.svg)

最明显的收益在 MBPP（3-shot Pass@1）：领域路由 58.40%，纯蒸馏 54.80%，纯 NTP 53.00%。最大的代价在 RACE（5-shot 准确率）：领域路由 44.98%，两组基线分别为 45.74% 和 46.89%。其余差距里有些小于 0.2 个百分点；论文报告三次评测的均值，图中差值按表中精度计算。[论文表 3、10](https://github.com/Ben3892/domain_routing_distillation/blob/383ff67d1ebba8e351776b2247f0f607bb0360b5/Let_the_Data_Decide.pdf)

这组结果让我选择领域路由来兼顾通用能力和多次采样推理。还有一个需要单独验证的问题：按配比算，领域路由约有 33% 的 token 用蒸馏。收益有多少来自蒸馏占比本身，又有多少来自恰好把这部分预算放在通用域？公开仓库提供了相同全局 KD 权重的混合目标，以及匹配 KD token 数的随机路由配置。两者是后续对照，论文表 10 没有报告它们的目标模型结果。[匹配对照配置](https://github.com/Ben3892/domain_routing_distillation/blob/383ff67d1ebba8e351776b2247f0f607bb0360b5/projects/README.md)

<details>
<summary>展开两组消融：Top-k 和温度各改变了什么？</summary>

<p><strong>扩大 Top-k，更多实际 token 能进入候选集。</strong> 固定温度 1，Top-1 到 Top-256 的覆盖率从 71.57% 升至 98.76%。同时，命中后实际 token 的平均概率从 1 降至 0.6439。图 1 左上和中上两栏分别展示了这两种变化。</p>

<a href="../../images/domain-routing/topk-diagnostics.webp"><img src="../../images/domain-routing/topk-diagnostics.webp" width="1680" height="927" loading="lazy" style="display:block;max-width:100%;height:auto" alt="温度为 1 时，Top-k 从 1 增至 256，实际 token 的覆盖率从 71.57% 升至 98.76%。"></a>

<p><strong>调高温度，概率会在同一组候选之间重新分配。</strong> 固定 Top-256，从温度 0.25 调到 1，候选成员保持相同，教师分布的熵从 0.1909 升至 1.1166。图 2 显示，首选 token 分到的概率随之下降。</p>

<a href="../../images/domain-routing/temperature-diagnostics.webp"><img src="../../images/domain-routing/temperature-diagnostics.webp" width="1680" height="507" loading="lazy" style="display:block;max-width:100%;height:auto" alt="固定 Top-256，温度从 0.25 升至 1，教师分布的熵从 0.1909 升至 1.1166。"></a>

<p><a href="https://github.com/Ben3892/domain_routing_distillation/blob/383ff67d1ebba8e351776b2247f0f607bb0360b5/Let_the_Data_Decide.pdf">论文 §6.3–6.4，图 1–2</a></p>
</details>

## 从代理实验到目标模型

我搭建了离线 Forward KL 训练流程，在 T 级预训练数据上开展裁剪恢复，并比较不同领域、Top-k、温度和 LM loss 权重。裁剪后的 V1 Base 在代表性评测上保留教师约 92% 的能力，数学为 85%，代码为 88%。这些是裁剪后的起点；前面的等预算实验比较后续训练目标。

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

其中 \\(\lambda_d\\) 是领域 \\(d\\) 的固定目标开关，而不是由模型动态学习的路由权重。在论文三域对照中，General 使用 \\(\lambda_d=1\\)，Math/Code 使用 \\(\lambda_d=0\\)。该形式化直接表达了“按数据域路由监督目标”的核心思路。

## 思考
- 领域条件目标也可以从不同训练目标学习速度不一致的角度理解，后续可结合 GradNorm 等工作继续分析。

- Teacher Logits 可以视为比 One-hot Label 更密集的训练信号。

> 公开页面仅展示可对外说明的方法与结果，具体模型和内部实验配置已省略。

## 开源实现与复现范围

[domain_routing_distillation](https://github.com/Ben3892/domain_routing_distillation) 已于 **2026-11-26** 合并 [实验启动器、matched controls 与论文实验协议](https://github.com/Ben3892/domain_routing_distillation/pull/1)。公开配置覆盖 LM、KD、领域路由、匹配 KD 预算的混合/随机对照，以及 Top-k、温度、OTMass 与 Entropy 路由设置。

CPU 合成 smoke 用于检查目标与路由行为。完整 GPU 复现仍需训练数据、teacher 缓存、checkpoint、评测 harness 与后端接入；入口、控制变量及 CPU/Megatron 温度实现的差异见 [实验指南](https://github.com/Ben3892/domain_routing_distillation/blob/main/projects/README.md)。
