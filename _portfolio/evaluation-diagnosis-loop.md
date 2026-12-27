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
excerpt: "以四维能力切片、三层操作组合诊断和有界加权无放回采样连接评测失败与训练数据干预，并开源题级评测闭环与 AIME 公开响应回放。"
author_profile: true
share: false
comments: false
read_time: false
---

## BBH 从 47.27 降到 25.14，该补推理数据还是查训练目标？

模型已经写出正确答案，却在答案之后继续生成无关文本。保持训练数据、模型架构、优化器与其余超参数不变，仅恢复对结束符 `<EOS>` 的 loss 监督，BBH 得分就从 **25.14** 回升至 **66.44**，超过续训前热启模型的 **47.27**（数据来源：[arXiv:2606.28471v1 表 23、表 25](https://arxiv.org/html/2606.28471v1)，对应仓库版 PDF 表 24、表 26）。这一单变量对照表明：严格匹配任务掉分时，必须先拆分**输出终止监督**与**底层推理能力**，而不是盲目调整训练数据配比。

本页聚焦共同第一作者（排第 2）预印本 [Data and Evaluation Closed-Loop（arXiv:2606.28471v1）](https://arxiv.org/html/2606.28471v1)（[论文摘要]({{ '/publication/data-and-evaluation-closed-loop/' | relative_url }})）中的**下游题级评测诊断、四维能力切片、三层求解操作组合诊断与定向采样闭环**，以及开源仓库 [`data_evaluation_loop`](https://github.com/Ben3892/data_evaluation_loop) 中的题级评测与回放契约；上游数学/代码数据生产与质量过滤流水线见配套项目页 [数学与代码数据合成—过滤—评测闭环]({{ '/portfolio/math-code-data-pipeline/' | relative_url }})。

### 案例一：输出约束诊断定位 `<EOS>` 监督缺陷

在案例一（[arXiv:2606.28471v1 §4.1](https://arxiv.org/html/2606.28471v1)）中，研究团队从热启 checkpoint 出发（仓库版 PDF 表 19 记录了该 MoE 架构配置：36 层、隐藏维 2880、128 路由专家、Top-8 激活；`arXiv:2606.28471v1` 略去了该架构表），在 50% 通用 / 30% 数学 / 20% 代码混合语料上续训 **200B tokens** 得到 `Base`。几乎全部基准大幅上升（如 GSM8K `53.60 → 68.54`，MATH Minerva `29.52 → 43.04`），唯独 BBH 从 **47.27** 骤降至 **25.14**（相对降幅 **−46.82%**）。

**先做输出约束拆解，再看预测级审计。** 按输出约束维度分解（`arXiv` 表 20 / 仓库版 PDF 表 21），BBH 是一个极度依赖格式与终止边界的基准：87.04% 样本处于最高格式刚性（`format_rigidity = 3`），100% 为最高精确性要求，93.67% 采用精确匹配（`exact_match`）。退化在封闭答案集（`closed_set`，`50.30 → 25.86`，`n = 5,545`）和单选题（`mcq_single`，`47.48 → 21.18`，`n = 4,760`）上尤为剧烈——在有限选项题上出现如此幅度的掉分，很难归结为推理能力退化。

对这 **5,545** 条封闭集/单选预测做输出审计发现：续训后，过滤回复（`filtered_resps`）以金标答案开头的比例实际上从 **50.39% 升至 69.25%**；但在前缀命中的样本里，原评分器的判对率却从 **99.82% 暴跌至 37.34%**。带多余后缀的比例从 **0.18%** 跃升至 **62.66%**，平均后缀长度由 `0.01 ± 0.28` 字符增至 `394.18 ± 733.48` 字符，且约 **60%** 的多余后缀以预训练文档起始标记 `<begin_url>` 开头。排查训练流水线后确认：序列化数据中 `<EOS>` 占比 0.1% 且位置正确，但其位置的 loss mask 被错误置零，模型能注意到 `<EOS>` 却从未被监督去预测它。

<figure style="display:block">
  <a href="{{ '/images/eval-loop/resp_length_before_1.png' | relative_url }}"><img src="{{ '/images/eval-loop/resp_length_before_1.png' | relative_url }}" loading="lazy" style="display:block;max-width:100%;height:auto;background:#fff;border-radius:8px" alt="修复 EOS 监督前，BBH 审计子集上热启模型与续训基线的原始回复（resps）与过滤后回复（filtered_resps）字符长度分位数对比。"></a>
  <figcaption>图 1：恢复 EOS 监督前 BBH 审计子集的回复长度分位数（图源：仓库版 PDF，对应 arXiv:2606.28471v1 Fig. 2）。右图 filtered_resps 中位数由 3 字符跳升至 96 字符、p90 达 1,931 字符，直接暴露终止异常。</figcaption>
</figure>

**单变量恢复 `<EOS>` 监督（`Exp`）。** 保持训练语料、架构、优化器与其他全部超参数一致，仅取消 `<EOS>` 位置的 loss 屏蔽：

<div class="table-scroll" markdown="1">

| 评测指标（arXiv 表 23、25） | 热启（Warm-start） | 屏蔽 EOS（Base） | 恢复 EOS（Exp） | Exp 相对 Base |
| --- | ---: | ---: | ---: | ---: |
| BBH 综合得分 | 47.27 | 25.14 | **66.44** | +41.30 |
| HumanEval（few-shot） | 28.05 | 32.32 | **42.07** | +9.75 |
| GSM8K | 53.60 | 68.54 | **71.34** | +2.80 |
| DROP | 38.56 | 42.74 | **46.47** | +3.73 |
| 金标作为前缀命中率（n=5,545） | 50.39% | 69.25% | **69.31%** | +0.06 pp |
| 前缀命中后评分器判对率 | 99.82% | 37.34% | **99.69%** | +62.35 pp |
| filtered_resps 长度中位数 | 3 字符 | 96 字符 | **3 字符** | −93 字符 |

</div>

<figure style="display:block">
  <img src="{{ '/images/interview/eos.svg' | relative_url }}" loading="lazy" style="display:block;max-width:100%;height:auto;border-radius:8px" alt="恢复 EOS 监督前后，金标前缀命中率为 69.25% 与 69.31%，命中后的判对率为 37.34% 与 99.69%，BBH 得分为 25.14 与 66.44。">
  <figcaption>图 2：单变量恢复 EOS 监督前后的 BBH 得分与前缀审计对比（图源：作者依据 arXiv:2606.28471v1 表 23、表 25 绘制）。</figcaption>
</figure>

<figure style="display:block">
  <a href="{{ '/images/eval-loop/resp_length_after_1.png' | relative_url }}"><img src="{{ '/images/eval-loop/resp_length_after_1.png' | relative_url }}" loading="lazy" style="display:block;max-width:100%;height:auto;background:#fff;border-radius:8px" alt="恢复 EOS 监督后，实验模型（Exp）在原始回复与过滤后回复各分位数的字符长度均回落至热启模型水平。"></a>
  <figcaption>图 3：单变量恢复 EOS 监督后的长度分位数对比（图源：仓库版 PDF，对应 arXiv:2606.28471v1 Fig. 3）。Exp 组在 filtered_resps 各分位数回落至 3–9 字符，与热启基线一致。</figcaption>
</figure>

修复前后金标前缀命中率仅差 `0.06` 个百分点，变化几乎全部发生在「写出正确答案之后是否及时终止」——`Exp` 的多余后缀率从 `62.66%` 降至 `0.31%`，平均后缀长度回落到 `0.02 ± 0.42` 字符。这一结论限定在对应热启模型与评测协议内，也说明严格匹配任务掉分时必须联查原始输出、过滤提取与终止监督。

## 什么时候确实值得调整训练数据？操作组合诊断与定向采样

在案例二（[arXiv:2606.28471v1 §4.2](https://arxiv.org/html/2606.28471v1)）中，团队在**另一组独立热启 checkpoint**（与案例一起始模型不同；其常规评测为 BBH `60.51`、GSM8K `69.67`、MathQA `52.16`、MATH Minerva `41.92`）上观察到困难数学能力缺口：零样本 `Pass@1` 在 MATH500 / AIME 2025 / AIME 2026 分别为 `7.47 / 0.05 / 0.00`，其中 **AIME 2026 即使在 `Pass@128` 下仍为 `0.00%`**——在该解码配置与 `k ≤ 128` 采样预算内，重复采样无法浮现有效解题轨迹，说明此时需要训练数据干预（不外推到任意测试时扩展方案）。

### 三层求解操作组合诊断（n = 9,304）

聚合 GSM8K、MathQA 与 MATH（Minerva）共 **9,304** 条数学诊断样本，按求解操作标签集合做三层递进拆解：

1. **第一层：单操作包容切片错误率（[arXiv:2606.28471v1 表 28](https://arxiv.org/html/2606.28471v1)，对应仓库版 PDF 表 29）**。高支持度单操作中，`constraint_tracking`（错误率 **75.61%**，`n=1,685`）、`boundary_case_reasoning`（**74.26%**，`n=913`）、`counting`（**66.49%**，`n=970`）与 `symbolic_transformation`（**61.25%**，`n=2,867`）错误率最高。需要特别澄清：**表 28 中的 `arithmetic_computation` 切片（`n = 8,858`，准确率 `49.14%` / 错误率 `50.86%`）是包容切片，包含所有带算术标签的题目，而非纯算术对照组**。对照精确操作集合表（`arXiv` 表 31 / 仓库版 PDF 表 32）：仅含 `arithmetic_computation` 的精确子集（`n=388`）准确率达 **74.48%**，而同时叠加概念对齐、列方程、多跳组合与符号变换的五操作精确子集（`n=368`）准确率骤降至 **27.45%**。
2. **第二层：成对伴随退化（`Δ_pair`，图 4）**。固定锚点操作，度量引入伴随操作后的相对准确率降幅。如下图所示，以全部带 `arithmetic_computation` 标签题目（`49.14%`）为锚点，叠加 `fact_recall` 仅相对下降 `6.8%`，而共现 `symbolic_transformation`（`−22.8%`）、`counting`（`−31.2%`）、`boundary_case_reasoning`（`−50.6%`）、`constraint_tracking`（`−51.3%`）或 `physical_state_simulation`（`−66.2%`）时相对降幅高达 **22.8%–66.2%**。同类模式在 `equation_formulation`（`41.09%`）、`multi_hop_composition`（`40.24%`）与 `symbolic_transformation`（`38.75%`）上稳定复现，表明约束追踪与边界情形推理是系统性的难度放大器。
3. **第三层：三元组非加性组合效应（`C(u; o_i, o_j)`）**。筛选支持度 `n ≥ 30` 且三元组相对降幅超过两个成对降幅之和的超加性组合（`A_comp > 0`，保留 Top-30）。以算术为锚点的三元组大多接近可加（最强非加性项仅 `−9.5%`），而围绕 `counting`、`compare_or_rank` 与 `symbolic_transformation` 的组合出现显著超加性退化——例如 `counting` 叠加 `(equation_formulation, compare_or_rank)` 达 **−42.7%**、叠加 `(symbolic_transformation, compare_or_rank)` 达 **−38.0%**，`symbolic_transformation` 叠加 `(fact_recall, compare_or_rank)` 达 **−33.9%**。这一诊断关联用于锁定后续受控实验的候选补弱方向，本身不直接构成因果证明。

<figure style="display:block">
  <a href="{{ '/images/eval-loop/arithmetic_computation_1.png' | relative_url }}"><img src="{{ '/images/eval-loop/arithmetic_computation_1.png' | relative_url }}" loading="lazy" style="display:block;max-width:100%;height:auto;background:#fff;border-radius:8px" alt="以 arithmetic_computation 为锚点（全部带算术标签题目准确率 49.14%）时，与不同伴随操作组合的相对准确率变化 Δ_pair。"></a>
  <figcaption>图 4：以带 arithmetic_computation 标签全体题为锚点的成对伴随退化 Δ_pair（图源：仓库版 PDF，对应 arXiv:2606.28471v1 Fig. 10）。该锚点为包容切片（n=8,858，准确率 49.14%，非纯算术子集），用于识别共现退化并定位受控实验目标。</figcaption>
</figure>

### 等预算定向采样受控对照（100B tokens）

在固定 **100B tokens** 续训总预算、相同热启模型与 `50/30/20`（通用/数学/代码）配方下，从同一份 15B 数学合成指令候选池中抽取 **10B tokens**：基线组（`Base`）执行常规无弱项加权采样；实验组（`Exp`）按 [arXiv:2606.28471v1 式 11](https://arxiv.org/html/2606.28471v1) 为命中样本赋权（先选最高阶命中特征、再取该阶最大 `Weak(F)` 分），并通过 **Efraimidis–Spirakis 有界无放回加权蓄水池采样**（单样本最多重复 `d_max = 2` 次）抽取等量预算。完整多采样预算结果如下（[arXiv:2606.28471v1 表 33](https://arxiv.org/html/2606.28471v1)，对应仓库版 PDF 表 34）：

<div class="table-scroll" markdown="1">

| 独立基准（零样本） | 预算 | 热启（Warm-start） | 常规续训（Base） | 定向采样（Exp） | Exp − Base |
| --- | --- | ---: | ---: | ---: | ---: |
| MATH500 | pass@1 | 7.47% | 7.33% | **7.97%** | +0.64 pp |
| MATH500 | pass@16 | 46.12% | 45.73% | **48.97%** | +3.24 pp |
| MATH500 | pass@32 | 57.94% | 57.87% | **61.39%** | +3.52 pp |
| MATH500 | pass@128 | 76.00% | 77.20% | **81.00%** | **+3.80 pp** |
| AIME 2025 | pass@1 | 0.05% | 0.05% | **0.73%** | +0.68 pp |
| AIME 2025 | pass@16 | 0.83% | 0.83% | **8.65%** | +7.82 pp |
| AIME 2025 | pass@32 | 1.67% | 1.67% | **13.44%** | +11.77 pp |
| AIME 2025 | pass@128 | 6.67% | 6.67% | **26.67%** | **+20.00 pp** |
| AIME 2026 | pass@1 | 0.00% | 0.08% | **0.47%** | +0.39 pp |
| AIME 2026 | pass@16 | 0.00% | 1.20% | **6.32%** | +5.12 pp |
| AIME 2026 | pass@32 | 0.00% | 2.30% | **10.84%** | +8.54 pp |
| AIME 2026 | pass@128 | 0.00% | 6.67% | **26.67%** | **+20.00 pp** |
| HumanEval | pass@128 | 84.76% | 80.49% | 83.54% | +3.05 pp |

</div>

计算定向采样的净增量时，应以同预算 `Base` 作为对照基线：AIME 2026 热启为 `0.00%`，常规续训本身已提升至 `6.67%`，定向采样再额外带来 **+20.00 个百分点**（与 AIME 2025 一致）。随着 `k` 从 1 增至 128，同 `k` 下的 `Exp − Base` 差距在 AIME 2025（`+0.68 → +7.82 → +11.77 → +20.00 pp`）与 AIME 2026（`+0.39 → +5.12 → +8.54 → +20.00 pp`）上单调拉大，符合「新增了原本缺失的有效推理轨迹、但尚未收敛为最高概率主模态」的覆盖改善特征。同时，16 项常规基准（`arXiv` 表 32 / 仓库版 PDF 表 33）整体保持稳定：通用理解与知识项无系统性回退，MathQA（`52.53 → 53.27`）、MATH Minerva（`42.48 → 42.82`）与 HumanEval few-shot（`37.80 → 40.85`）小幅提升，仅 GSM8K（`69.90 → 68.61`）与 MBPP（`47.80 → 46.00`）出现轻度权衡。

### 目标三元组切片回测与双协议对照

为确认收益确实落在采样所针对的操作组合上，论文在 Top-10 目标操作三元组切片上按两种不同题集与协议做了 `Exp − Base` 回测归因：

- **诊断集 few-shot 单次判分（约 9,300 题，图 5）**：**8/10** 个三元组切片提升；**`arXiv:2606.28471v1` 图 6 统一报告平均增益为 `+0.19` 个百分点**（按图中 10 条四舍五入增量求均值亦为 `+0.187 ≈ +0.19 pp`；早期仓库版 PDF 图注/正文记作 `+0.18pt`）。两项同时包含 `constraint_tracking` 与 `equation_formulation` 的切片略有回落（`−0.62 pp` 与 `−0.11 pp`）。
- **独立 MATH500 题集 `Pass@128` 协议（图 6）**：相同 10 个操作三元组切片 **10/10 全部提升**，平均增益 **`+4.47` 个百分点**（单切片 `+1.47` 至 `+6.53 pp`），上述两个含约束追踪与列方程的三元组也转为正向提升（`+1.47 pp` 与 `+5.00 pp`）。

<figure style="display:block">
  <a href="{{ '/images/eval-loop/acc_tri.png' | relative_url }}"><img src="{{ '/images/eval-loop/acc_tri.png' | relative_url }}" loading="lazy" style="display:block;max-width:100%;height:auto;background:#fff;border-radius:8px" alt="few-shot 协议下 Top-10 高弱项操作三元组切片的准确率变化（Exp 减 Base，8/10 提升）。"></a>
  <figcaption>图 5：Top-10 目标操作三元组切片在诊断集 few-shot 协议下的 Δ_acc（图源：仓库版 PDF 资产 acc_tri.png，对应 arXiv:2606.28471v1 Fig. 6）。口径区分：arXiv 公开版报告均值 +0.19 个百分点，早期仓库版 PDF 图注记为 +0.18pt（8/10 切片提升）。</figcaption>
</figure>

<figure style="display:block">
  <a href="{{ '/images/eval-loop/acc_tri_passk.png' | relative_url }}"><img src="{{ '/images/eval-loop/acc_tri_passk.png' | relative_url }}" loading="lazy" style="display:block;max-width:100%;height:auto;background:#fff;border-radius:8px" alt="MATH500 Pass@128 协议下相同 Top-10 操作三元组切片的准确率变化（全部 10 个切片提升，均值 +4.47 个百分点）。"></a>
  <figcaption>图 6：相同 Top-10 操作三元组切片在 MATH500 Pass@128 协议下的 Δ_acc（图源：仓库版 PDF，对应 arXiv:2606.28471v1 Fig. 9；10/10 全部提升，均值 +4.47 个百分点）。</figcaption>
</figure>

两图对比与「候选轨迹覆盖改善」相一致，但需明确方法边界：图 5 与图 6 同时改变了**题集**（诊断集 vs MATH500）和**判分协议**（few-shot vs `Pass@128`），因此仅凭两图差异不能单独分离题集效应与协议效应，也不能将 few-shot 波动简单定性为纯粹的判分伪影。

## 评测与数据之间的中间层：四维能力切片与双层映射

上述两组性质迥异的案例，本质上共享同一套以**能力切片（Capability Slice）**为中间单位的分析工具链：Benchmark 名称太粗（把知识回忆、跨段推理与格式遵循混为一谈），单个错题又太噪（易受随机生成或解析抖动干扰）；只有共享结构化条件的样本切片才足够稳定、可映射到具体数据动作。

<figure style="display:block">
  <a href="{{ '/images/eval-loop/analysis_toolkit_overview.png' | relative_url }}"><img src="{{ '/images/eval-loop/analysis_toolkit_overview.png' | relative_url }}" loading="lazy" style="display:block;max-width:100%;height:auto;background:#fff;border-radius:8px" alt="分析工具链总览：从评测样本四维分类定位薄弱能力切片，经评测到数据映射规则形成目标数据画像，执行数据动作并通过受控实验在原切片上复验。"></a>
  <figcaption>图 7：分析工具链闭环总览（图源：仓库版 PDF，对应 arXiv:2606.28471v1 Fig. 1）。将聚合评测结果拆解为四维能力切片，经双层映射规则转化为可验证的数据干预假设，并在受控实验后回测原切片。</figcaption>
</figure>

工具链在 16 项预训练基准上由双模型（DeepSeek-V3.2 与 Qwen3.5 Plus）同提示独立标注并人工仲裁分歧，在非指令语料侧则用紧凑模型（Qwen3 30B-A3B / Gemma4 26B-A4B）辅以规则检查与抽样审计完成规模化标注。评测侧与数据侧通过四项显式维度对应和 LLM 辅助启发式规则衔接：

<div class="table-scroll" markdown="1">

| 评测四维维度 | 诊断回答的核心问题 | 显式数据侧对应（非指令语料） | 规则定位与边界 |
| --- | --- | --- | --- |
| 背景条件 | 样本依赖参数知识还是上下文？跨度、语篇形式与噪声如何？ | 领域（`domain`）、语篇形式（`discourse form`）、依赖跨度（`dependency scope`） | 细粒度领域与语篇共享标签空间；语言、参数/语境依赖与歧义噪声主要走指令数据映射。 |
| 任务类型 | 要求模型完成什么任务（事实问答、形式数学、代码生成等）？ | 主要对应指令数据侧目标规格 | 用于跨 Benchmark 聚合同类样本，避免被基准名称割裂。 |
| 求解操作 | 推出答案的最小充分中间操作路径是什么（多标签）？ | 操作机会（`operation opportunity`，9 大类含子类） | 评测—数据最核心桥梁，常为多对一或多对多映射；指示「存在可学模式」而非保证学会。 |
| 输出约束 | 答案形态、候选空间、格式刚性、精确度与判分规则是什么？ | 无非指令语料直接对应（由指令数据与终止监督承载） | 专门剥离表达、解析与终止失误，防止把格式/EOS 问题误诊为推理缺口。 |

</div>

**关键方法论边界**：映射规则（含面向复杂切片的 LLM 辅助画像规划）是**生成可检验数据假设的结构化启发式工具，而非因果结论**；任何由此提出的检索、重加权、合成或过滤方案都必须经过受控实验并在原切片上复验。

## 诊断打分、最高阶赋权与有界采样：公式与直觉

直觉上，操作组合定向采样要同时解决三个工程问题：**① 怎么把单操作错误率、成对伴随退化、三元组超加性困难合并成一个可比分数，同时不让样本数极少的噪声切片冲到榜首？② 当一条合成题同时命中多个不同阶数的弱项特征时，该按哪一个特征赋权？③ 怎样在不放回抽样下既偏好高弱项权重样本，又避免头部样本被无限复制导致过拟合？** 下文按推导顺序把核心公式与直觉写清。

### 1. 包容切片、成对退化与三元组非加性效应

设诊断集 `D` 中第 `i` 题的求解操作标签集为 `L(xᵢ)`、正确指示为 `cᵢ ∈ {0, 1}`。对任意操作组合特征 `F`（阶数 `|F| ∈ {1, 2, 3}`），包容切片 `D(F) = {xᵢ ∈ D : F ⊆ L(xᵢ)}` 的支持度、准确率与错误率分别为 `n(F) = |D(F)|`、`Acc(F)` 与 `Err(F) = 1 − Acc(F)`。固定锚点操作 `u`，引入伴随操作 `oᵢ` 的成对相对变化与引入一对伴随操作 `(oᵢ, oⱼ)` 的非加性组合效应定义为：

<div markdown="0" style="overflow-x:auto;padding:0.35em 0">
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><msub><mi>Δ</mi><mrow><mi mathvariant="normal">p</mi><mi mathvariant="normal">a</mi><mi mathvariant="normal">i</mi><mi mathvariant="normal">r</mi></mrow></msub><mrow><mo stretchy="true" form="prefix">(</mo><mi>u</mi><mo>;</mo><msub><mi>o</mi><mi>i</mi></msub><mo stretchy="true" form="postfix">)</mo></mrow><mo>=</mo><mfrac><mrow><mrow><mi mathvariant="normal">A</mi><mi mathvariant="normal">c</mi><mi mathvariant="normal">c</mi></mrow><mrow><mo stretchy="true" form="prefix">(</mo><mi>u</mi><mo>,</mo><msub><mi>o</mi><mi>i</mi></msub><mo stretchy="true" form="postfix">)</mo></mrow><mo>−</mo><mrow><mi mathvariant="normal">A</mi><mi mathvariant="normal">c</mi><mi mathvariant="normal">c</mi></mrow><mrow><mo stretchy="true" form="prefix">(</mo><mi>u</mi><mo stretchy="true" form="postfix">)</mo></mrow></mrow><mrow><mrow><mi mathvariant="normal">A</mi><mi mathvariant="normal">c</mi><mi mathvariant="normal">c</mi></mrow><mrow><mo stretchy="true" form="prefix">(</mo><mi>u</mi><mo stretchy="true" form="postfix">)</mo></mrow></mrow></mfrac><mo>×</mo><mn>100</mn></mrow></semantics></math>
</div>

<div markdown="0" style="overflow-x:auto;padding:0.35em 0">
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><mi>C</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>u</mi><mo>;</mo><msub><mi>o</mi><mi>i</mi></msub><mo>,</mo><msub><mi>o</mi><mi>j</mi></msub><mo stretchy="true" form="postfix">)</mo></mrow><mo>=</mo><mi>r</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>u</mi><mo>,</mo><msub><mi>o</mi><mi>i</mi></msub><mo>,</mo><msub><mi>o</mi><mi>j</mi></msub><mo stretchy="true" form="postfix">)</mo></mrow><mo>−</mo><mrow><mo stretchy="true" form="prefix">[</mo><mi>r</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>u</mi><mo>,</mo><msub><mi>o</mi><mi>i</mi></msub><mo stretchy="true" form="postfix">)</mo></mrow><mo>+</mo><mi>r</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>u</mi><mo>,</mo><msub><mi>o</mi><mi>j</mi></msub><mo stretchy="true" form="postfix">)</mo></mrow><mo stretchy="true" form="postfix">]</mo></mrow></mrow></semantics></math>
</div>

其中 `r(u, ·)` 是相对锚点 `Acc(u)` 的百分比变化。`C < 0` 表示三操作同现带来的准确率退化超过两个成对效应之和，即存在超加性组合瓶颈。

### 2. 三层综合弱项分与支持度收缩（式 3–7）

记 `[z]₊ = max(z, 0)`。三层诊断信号分别只在切片高于整体错误率、破坏锚点稳定性、或存在超加性交互时取正值，再乘以支持度可靠性因子 `ω(F)` 抑制低样本噪声切片：

<div markdown="0" style="overflow-x:auto;padding:0.35em 0">
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mtable><mtr><mtd columnalign="left" style="text-align: left"><msub><mi>A</mi><mrow><mi mathvariant="normal">r</mi><mi mathvariant="normal">a</mi><mi mathvariant="normal">w</mi></mrow></msub><mrow><mo stretchy="true" form="prefix">(</mo><mi>F</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>=</mo><msub><mrow><mo stretchy="true" form="prefix">[</mo><mrow><mi mathvariant="normal">E</mi><mi mathvariant="normal">r</mi><mi mathvariant="normal">r</mi></mrow><mrow><mo stretchy="true" form="prefix">(</mo><mi>F</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>−</mo><mrow><mi mathvariant="normal">E</mi><mi mathvariant="normal">r</mi><mi mathvariant="normal">r</mi></mrow><mrow><mo stretchy="true" form="prefix">(</mo><mi>D</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo stretchy="true" form="postfix">]</mo></mrow><mo>+</mo></msub></mtd></mtr><mtr><mtd columnalign="left" style="text-align: left"><msub><mi>A</mi><mrow><mi mathvariant="normal">p</mi><mi mathvariant="normal">a</mi><mi mathvariant="normal">i</mi><mi mathvariant="normal">r</mi></mrow></msub><mrow><mo stretchy="true" form="prefix">(</mo><mo stretchy="false">{</mo><mi>u</mi><mo>,</mo><mi>o</mi><mo stretchy="false">}</mo><mo stretchy="true" form="postfix">)</mo></mrow><mo>=</mo><mo>max</mo><mrow><mo stretchy="true" form="prefix">(</mo><msub><mrow><mo stretchy="true" form="prefix">[</mo><mi>−</mi><msub><mi>Δ</mi><mrow><mi mathvariant="normal">p</mi><mi mathvariant="normal">a</mi><mi mathvariant="normal">i</mi><mi mathvariant="normal">r</mi></mrow></msub><mrow><mo stretchy="true" form="prefix">(</mo><mi>u</mi><mo>;</mo><mi>o</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo stretchy="true" form="postfix">]</mo></mrow><mo>+</mo></msub><mo>,</mo><mspace width="0.167em"></mspace><msub><mrow><mo stretchy="true" form="prefix">[</mo><mi>−</mi><msub><mi>Δ</mi><mrow><mi mathvariant="normal">p</mi><mi mathvariant="normal">a</mi><mi mathvariant="normal">i</mi><mi mathvariant="normal">r</mi></mrow></msub><mrow><mo stretchy="true" form="prefix">(</mo><mi>o</mi><mo>;</mo><mi>u</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo stretchy="true" form="postfix">]</mo></mrow><mo>+</mo></msub><mo stretchy="true" form="postfix">)</mo></mrow></mtd></mtr><mtr><mtd columnalign="left" style="text-align: left"><msub><mi>A</mi><mrow><mi mathvariant="normal">c</mi><mi mathvariant="normal">o</mi><mi mathvariant="normal">m</mi><mi mathvariant="normal">p</mi></mrow></msub><mrow><mo stretchy="true" form="prefix">(</mo><mi>F</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>=</mo><munder><mo>max</mo><mrow><mi>u</mi><mo>∈</mo><mi>F</mi></mrow></munder><msub><mrow><mo stretchy="true" form="prefix">[</mo><mi>−</mi><mi>C</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>u</mi><mo>;</mo><mi>F</mi><mo>∖</mo><mo stretchy="false">{</mo><mi>u</mi><mo stretchy="false">}</mo><mo stretchy="true" form="postfix">)</mo></mrow><mo stretchy="true" form="postfix">]</mo></mrow><mo>+</mo></msub></mtd></mtr></mtable></semantics></math>
</div>

<div markdown="0" style="overflow-x:auto;padding:0.35em 0">
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mtable><mtr><mtd columnalign="left" style="text-align: left"><mi>ω</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>F</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>=</mo><mo>log</mo><mrow><mo stretchy="true" form="prefix">(</mo><mn>1</mn><mo>+</mo><mi>n</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>F</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo stretchy="true" form="postfix">)</mo></mrow><msqrt><mfrac><mrow><mi>n</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>F</mi><mo stretchy="true" form="postfix">)</mo></mrow></mrow><mrow><mi>n</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>F</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>+</mo><mi>κ</mi></mrow></mfrac></msqrt></mtd></mtr><mtr><mtd columnalign="left" style="text-align: left"><mrow><mi mathvariant="normal">W</mi><mi mathvariant="normal">e</mi><mi mathvariant="normal">a</mi><mi mathvariant="normal">k</mi></mrow><mrow><mo stretchy="true" form="prefix">(</mo><mi>F</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>=</mo><mi>ω</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>F</mi><mo stretchy="true" form="postfix">)</mo></mrow><mrow><mo stretchy="true" form="prefix">[</mo><msub><mi>A</mi><mrow><mi mathvariant="normal">r</mi><mi mathvariant="normal">a</mi><mi mathvariant="normal">w</mi></mrow></msub><mrow><mo stretchy="true" form="prefix">(</mo><mi>F</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>+</mo><msub><mi>A</mi><mrow><mi mathvariant="normal">p</mi><mi mathvariant="normal">a</mi><mi mathvariant="normal">i</mi><mi mathvariant="normal">r</mi></mrow></msub><mrow><mo stretchy="true" form="prefix">(</mo><mi>F</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>+</mo><msub><mi>A</mi><mrow><mi mathvariant="normal">c</mi><mi mathvariant="normal">o</mi><mi mathvariant="normal">m</mi><mi mathvariant="normal">p</mi></mrow></msub><mrow><mo stretchy="true" form="prefix">(</mo><mi>F</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo stretchy="true" form="postfix">]</mo></mrow></mtd></mtr></mtable></semantics></math>
</div>

特征池分层构建：保留全部单操作、按 `Weak(F)` 排序的 Top-M 操作对，以及满足支持度 `n(T) ≥ 30` 且超加性 `A_comp(T) > 0` 的 Top-K（`K = 30`）三元组，丢弃已被成对效应完全解释的冗余三元组。

### 3. 最高阶优先赋权（arXiv:2606.28471v1 式 11）与有界加权无放回采样

对合成指令池中每条标注有操作集 `L(s)` 的样本 `s`，其命中特征集合为 `Hits(s) = {F ∈ F_pool : F ⊆ L(s)}`。按照公开预印本 **[arXiv:2606.28471v1 式 (11)](https://arxiv.org/html/2606.28471v1)**，主导特征归因与采样权重统一采用**两步规则——先锁定最高命中阶数，再在该阶内取最高弱项分**：

<div markdown="0" style="overflow-x:auto;padding:0.35em 0">
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mtable><mtr><mtd columnalign="left" style="text-align: left"><msup><mi>r</mi><mo>⋆</mo></msup><mrow><mo stretchy="true" form="prefix">(</mo><mi>s</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>=</mo><munder><mo>max</mo><mrow><mi>F</mi><mo>∈</mo><mrow><mi mathvariant="normal">H</mi><mi mathvariant="normal">i</mi><mi mathvariant="normal">t</mi><mi mathvariant="normal">s</mi></mrow><mrow><mo stretchy="true" form="prefix">(</mo><mi>s</mi><mo stretchy="true" form="postfix">)</mo></mrow></mrow></munder><mrow><mo stretchy="true" form="prefix">|</mo><mi>F</mi><mo stretchy="true" form="postfix">|</mo></mrow></mtd></mtr><mtr><mtd columnalign="left" style="text-align: left"><msup><mi>F</mi><mo>⋆</mo></msup><mrow><mo stretchy="true" form="prefix">(</mo><mi>s</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>=</mo><munder><mrow><mo>arg</mo><mo>max</mo></mrow><mrow><mi>F</mi><mo>∈</mo><mrow><mi mathvariant="normal">H</mi><mi mathvariant="normal">i</mi><mi mathvariant="normal">t</mi><mi mathvariant="normal">s</mi></mrow><mrow><mo stretchy="true" form="prefix">(</mo><mi>s</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>,</mo><mspace width="0.167em"></mspace><mrow><mo stretchy="true" form="prefix">|</mo><mi>F</mi><mo stretchy="true" form="postfix">|</mo></mrow><mo>=</mo><msup><mi>r</mi><mo>⋆</mo></msup><mrow><mo stretchy="true" form="prefix">(</mo><mi>s</mi><mo stretchy="true" form="postfix">)</mo></mrow></mrow></munder><mrow><mi mathvariant="normal">W</mi><mi mathvariant="normal">e</mi><mi mathvariant="normal">a</mi><mi mathvariant="normal">k</mi></mrow><mrow><mo stretchy="true" form="prefix">(</mo><mi>F</mi><mo stretchy="true" form="postfix">)</mo></mrow></mtd></mtr><mtr><mtd columnalign="left" style="text-align: left"><msub><mi>w</mi><mi>s</mi></msub><mo>=</mo><mrow><mi mathvariant="normal">W</mi><mi mathvariant="normal">e</mi><mi mathvariant="normal">a</mi><mi mathvariant="normal">k</mi></mrow><mrow><mo stretchy="true" form="prefix">(</mo><msup><mi>F</mi><mo>⋆</mo></msup><mrow><mo stretchy="true" form="prefix">(</mo><mi>s</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo stretchy="true" form="postfix">)</mo></mrow></mtd></mtr></mtable></semantics></math>
</div>

获得正权重 `w_s` 后，采用 **Efraimidis–Spirakis 有界无放回加权蓄水池采样**：每条命中样本最多展开 `d_max = 2` 个独立候选槽位，每个槽位独立抽取 `u ~ Uniform(0, 1)` 并生成指数竞争键（exponential-race key），最终保留键值最小的 `Q_match` 个槽位：

<div markdown="0" style="overflow-x:auto;padding:0.35em 0">
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><msub><mi>k</mi><mi>s</mi></msub><mo>=</mo><mi>−</mi><mfrac><mrow><mo>log</mo><mi>u</mi></mrow><msub><mi>w</mi><mi>s</mi></msub></mfrac><mo>,</mo><mspace width="2em"></mspace><mi>u</mi><mo>∼</mo><mrow><mi mathvariant="normal">U</mi><mi mathvariant="normal">n</mi><mi mathvariant="normal">i</mi><mi mathvariant="normal">f</mi><mi mathvariant="normal">o</mi><mi mathvariant="normal">r</mi><mi mathvariant="normal">m</mi></mrow><mrow><mo stretchy="true" form="prefix">(</mo><mn>0</mn><mo>,</mo><mn>1</mn><mo stretchy="true" form="postfix">)</mo></mrow></mrow></semantics></math>
</div>

由于 `−log u ~ Exp(1)`，权重 `w_s` 越大的样本，其键值随机越小、越容易被选中；同时槽位上限 `d_max = 2` 严格防止少数极高权样本在 10B 预算中被过度重复。

### 4. 开源评测闭环的无偏 `pass@k` 估计量

在题级重复作答评估中，单题提交 `n` 次独立采样且答对 `c` 次时，开源实现（[`eval_loop.py`](https://github.com/Ben3892/data_evaluation_loop/blob/main/data_synthetic_pipeline/eval_loop.py)）按 [Chen et al. (2021)](https://arxiv.org/pdf/2107.03374) 无偏公式计算题级 `pass@k`，并在 `n < k` 时显式返回 `null`、单独汇报有效覆盖题数 `eligible_questions / total_questions`：

<div markdown="0" style="overflow-x:auto;padding:0.35em 0">
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><mrow><mi mathvariant="normal">p</mi><mi mathvariant="normal">a</mi><mi mathvariant="normal">s</mi><mi mathvariant="normal">s</mi></mrow><mo>@</mo><mi>k</mi><mo>=</mo><mn>1</mn><mo>−</mo><mfrac><mrow><mo stretchy="true" form="prefix">(</mo><mfrac linethickness="0"><mrow><mi>n</mi><mo>−</mo><mi>c</mi></mrow><mi>k</mi></mfrac><mo stretchy="true" form="postfix">)</mo></mrow><mrow><mo stretchy="true" form="prefix">(</mo><mfrac linethickness="0"><mi>n</mi><mi>k</mi></mfrac><mo stretchy="true" form="postfix">)</mo></mrow></mfrac><mspace width="1.2em"></mspace><mrow><mo stretchy="true" form="prefix">(</mo><mi>n</mi><mo>≥</mo><mi>k</mi><mo stretchy="true" form="postfix">)</mo></mrow></mrow></semantics></math>
</div>

## 论文公开版、仓库版 PDF 与开源实现的口径区分

研究过程中，公开预印本（`arXiv:2606.28471v1`）、仓库随附早期 PDF（`Data_and_Evaluation_Closed_Loop.pdf`，2026-06-25）与开源代码仓（`Ben3892/data_evaluation_loop`）存在若干编号、公式与边界差异。为避免混用口径，下表显式对照三方差异：

<div class="table-scroll" markdown="1">

| 核对项 | arXiv 公开版（2606.28471v1） | 仓库版 PDF（2026-06-25） | 开源仓库实现（data_evaluation_loop） |
| --- | --- | --- | --- |
| 表号与架构表 | 略去热启 MoE 架构表；案例一为表 19–25，案例二单操作为**表 28**、Pass@K 主表为**表 33**。 | 保留表 19（MoE 架构：36 层、隐维 2880、128 专家、Top-8）；后续表号顺移 +1（表 29 / 表 34）。 | `README.md` 与 [论文实验指南](https://github.com/Ben3892/data_evaluation_loop/blob/main/docs/PAPER_EXPERIMENTS_zh.md) 以 arXiv v1 为准并注明差异。 |
| 样本赋权公式 | **式 (11)** 统一归因与赋权：先取最高命中阶数，再在该阶内取最大 `Weak(F)` 作为 `w_s`。 | 式 (11) 用于归因报告；式 (12) 跨所有命中阶数直接取最大 `Weak(F)` 作为 `w_s`。 | 样本级加权采样器运行在外部训练数据流水线，不在独立仓库 CLI 内。 |
| 预算分配参数 | 式 (12)–(13) 取 `ρ = 1.0`，优先以匹配池填满预算（上限 `n_m · d_max`），不足时由未匹配池均匀补齐。 | 式 (13)–(14) 以 `ρ ∈ [0, 1)` 表示未匹配池覆盖保留比例，其余分配给匹配池。 | 仓库 `optimize-mixture` 面向生成任务调用预算，而非样本级加权蓄水池采样。 |
| Fig. 6 均值 | Top-10 三元组诊断集 few-shot 平均增益记为 **`+0.19` 个百分点**（8/10 提升）。 | 图注与正文记为 `+0.18pt`；本页嵌入的 6 张 PNG 图来自该 PDF 资产集。 | 离线回放与工作台提供题级 `per_question`、`pass@k` 与四格迁移统计，不内含论文训练日志。 |

</div>

## 开源评测闭环实现、公开回放与验证边界

开源仓库 [`data_evaluation_loop`](https://github.com/Ben3892/data_evaluation_loop) 落地了离线题级评测与错误归因最小闭环，坚持将**过程标注**、**最终答案正确性**与**重复作答统计**三者独立保存（答对的轨迹仍可能含已确认过程错误；答错且未审核的轨迹 `first_error` / `primary_error` 必须为 `null`，避免把单次正误或 `null` 误读为过程正确）：

<div class="table-scroll" markdown="1">

| 环节 | 核心文件 / 契约 | 已实现与验收范围 |
| --- | --- | --- |
| 结果 Schema | [result schema](https://github.com/Ben3892/data_evaluation_loop/blob/main/schemas/evaluation-result.schema.json) | Draft-07 契约，以 `run_id` / `task_id` / `sample_id` / `attempt_id` / `protocol` 唯一索引，严格隔离 `direct` 与 `reasoning` 协议。 |
| 过程归因校验 | [eval_loop.py](https://github.com/Ben3892/data_evaluation_loop/blob/main/data_synthetic_pipeline/eval_loop.py) | 强制 `step_id` 唯一升序、`incorrect` 步骤必带类型与证据；自动派生最早已确认 `first_error`；`primary_error` 独立指定且禁止 `unreviewed` 写入错误断言。 |
| AIME 判分与提取 | [aime-integer.v1](https://github.com/Ben3892/data_evaluation_loop/blob/main/data_synthetic_pipeline/eval_assets/aime-integer.v1.json) | 0–999 整数规范化与确定性判分；`--aime-raw-response` 按末尾唯一 `\boxed{...}` 协议提取原始响应，无法定位时记空串但照常计入尝试数 `n`。 |
| 配对与 `pass@k` | [eval_loop.py](https://github.com/Ben3892/data_evaluation_loop/blob/main/data_synthetic_pipeline/eval_loop.py) | 按题计算无偏 `pass@k` 宏平均并报告合格题数覆盖；按 `task` / `sample` / `attempt` / `protocol` 统计四格迁移，拦截 `model_mismatch` 与 `reference_mismatch`。 |
| 公开响应回放 | [AIME24 回放夹具](https://github.com/Ben3892/data_evaluation_loop/blob/main/fixtures/aime24-public-replay.json) | 锁定 6 个上游预测文件的 SHA-256 校验和，对 2024 AIME I 第 2 题（`025`）与 II 第 6 题（`055`）共 2 题 × 2 模型 × 3 次采样 = 12 条真实响应做回归验收。 |
| 本地工作台 | [workbench/README.md](https://github.com/Ben3892/data_evaluation_loop/blob/main/workbench/README.md) | 无构建本地浏览器界面，支持导入/回放题级结果、核对错误步骤与查看历史对比快照（评分与 `pass@k` 统计由 Python CLI 执行）。 |

</div>

### 近期开源里程碑与评测协议审计

- **2026-11-20** 合并 [PR #2 · AIME 整数判分与 pass@k](https://github.com/Ben3892/data_evaluation_loop/pull/2)：以 1983 AIME 第 1 题（金标 `060`）构建 7 条手工验收夹具，校验整数规范化、协议隔离、首错/主因独立性与覆盖不足返回 `null`。
- **2026-11-25** 合并 [PR #4 · 公开 AIME 2024 响应回放与契约校验](https://github.com/Ben3892/data_evaluation_loop/pull/4)：完成 12 条公开原始响应、4 个题级分组、6 个配对（四格迁移 2/1/1/2）与 1 条显式过程标注的端到端回归验收（属固定小切片回归测试，**不是**完整 AIME 榜单评测）。
- **2026-11-28** 合并 [PR #5 · 启动命令与两组论文实验指南](https://github.com/Ben3892/data_evaluation_loop/pull/5)：提供 EOS 前缀审计本地验证脚本、AIME 多次作答复核协议与控制变量清单。
- **评测框架提示词与解析审计**：评测闭环同样把基准提示词与提取脚本纳入审计范围，而非默认评测工具本身无缺陷（例如在本地维护的 `lm-evaluation-harness` fork 分支 `fix/minerva-math-fewshot-prompt` 中定位并修正了 `minerva_math` few-shot 模板的多余花括号与 `align*` 换行 LaTeX 转义问题）。

### 局限性与未完成边界

- **非指令语料分支尚待对称验证**：两组论文受控实验分别检验了训练终止监督修复与指令数据分支的定向采样；依据同一数据画像对非指令预训练语料做检索、重加权或过滤的对称对照，仍留待后续实验。
- **采样超参与约束追踪合成覆盖**：案例二验证了一组特定复合弱项分与 `d_max = 2` 上限，更系统的权重校准与重复上界消融尚待开展；针对 `constraint_tracking` 单操作样本偏稀疏的问题，更直接覆盖约束追踪的指令合成是自然迭代方向。
- **开源仓库的复现边界**：公开入口可离线校验固定响应、AIME 提取契约、配对迁移与 `pass@k`（当前 37 项离线单测全通，外加 1 项需配置上游响应目录的公开回放测试）；论文完整训练归因仍需另备原始语料、对照 checkpoint 与完整日志，且开源仓库尚未接入 SimpleQA 语义判分、外部 `math-verify`、在线模型 rollout 或自动步骤标注。

相关文档与链接：[数学与代码数据合成—过滤—评测闭环]({{ '/portfolio/math-code-data-pipeline/' | relative_url }}) · [论文摘要页]({{ '/publication/data-and-evaluation-closed-loop/' | relative_url }}) · [预印本 arXiv:2606.28471v1](https://arxiv.org/html/2606.28471v1) · [AIME 接入说明](https://github.com/Ben3892/data_evaluation_loop/blob/main/docs/AIME_INTEGRATION_zh.md) · [评测闭环实施报告](https://github.com/Ben3892/data_evaluation_loop/blob/main/docs/EVALUATION_LOOP_IMPLEMENTATION_zh.md) · [启动与论文实验指南](https://github.com/Ben3892/data_evaluation_loop/blob/main/docs/PAPER_EXPERIMENTS_zh.md)
