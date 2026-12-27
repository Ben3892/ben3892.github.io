---
title: "数学与代码数据合成—过滤—评测闭环"
collection: portfolio
permalink: /portfolio/math-code-data-pipeline/
published: true
order: 2
period: "2025.08 — 2025.12"
project_type: "DATA & EVALUATION"
repository_url: "https://github.com/Ben3892/data_evaluation_loop"
role: "数据策略 · 质量评测"
stack:
  - Data Synthesis
  - LLM Filtering
  - Sandbox Validation
  - Capability Evaluation
excerpt: "构建数学与代码训练数据的合成、分层校验、两级过滤与受约束自迭代闭环，通过等 Token 对照验证数据质量与结构覆盖收益。"
author_profile: true
share: false
comments: false
read_time: false
---

## 同样多的训练 token，哪批数学和代码数据值得保留？

退火与持续预训练阶段的核心决策不是继续堆砌数据总量，而是在固定训练 token 预算下筛选真正补齐薄弱能力的数据子集。围绕这一目标，我在数学与代码数据流水线实践中参与了知识点组合合成、质量过滤、代码沙箱校验、多答案投票与等预算质量评测等环节的方法梳理与实验验证（相关公开对照见共同第一作者排第 2 的预印本 [arXiv:2606.28471v1](https://arxiv.org/html/2606.28471v1)，此处按公开署名呈现研究与工程实践，不超出署名范围声称整套生产系统的个人独立搭建）。

在整个数据—评测闭环中，本页聚焦**上游数据侧生产、校验与治理流水线**（知识点抽取、三类解耦合成、成本递增式质量漏斗、内在数据评估与受约束提案），与下游 [能力诊断与题级评测闭环]({{ '/portfolio/evaluation-diagnosis-loop/' | relative_url }}) 形成明确分工与双向衔接：上游把薄弱能力切片转化为可追溯、可校验的候选池，下游在受控训练后按原切片复验并把新发现的薄弱组合回流至下一轮数据生产。

公开论文中可核验的等 Token 受控对照见 [arXiv:2606.28471v1 §4.2（表 33）](https://arxiv.org/html/2606.28471v1)：在固定 100B tokens 续训预算与 50/30/20（通用/数学/代码）配比下，从 15B 数学合成指令候选池中按薄弱求解操作组合定向采样 10B tokens，相对同预算常规采样基线（Base），MATH500 `pass@128` 从 **77.20%** 提升至 **81.00%**（`+3.80` 个百分点），AIME 2025 与 AIME 2026 `pass@128` 均从 **6.67%** 提升至 **26.67%**（`+20.00` 个百分点）。

相关入口：[能力诊断与题级评测闭环]({{ '/portfolio/evaluation-diagnosis-loop/' | relative_url }}) · [预印本摘要（arXiv:2606.28471v1）]({{ '/publication/data-and-evaluation-closed-loop/' | relative_url }}) · [论文原文（arXiv HTML）](https://arxiv.org/html/2606.28471v1) · [公开仓库](https://github.com/Ben3892/data_evaluation_loop)

## 端到端数据生产、校验与自迭代闭环

数据生产容易陷入两个常见陷阱：一是把生成、改写、过滤耦合进一条黑盒脚本，改动一个环节就无法在冻结候选池上做 A/B 归因；二是让语义打分覆盖确定性错误，导致算错答案或跑不通测试的样本混入训练集。为此，数据侧流水线采用**版本化任务定义 + 三条解耦生成链路 + 成本递增式硬/软过滤漏斗 + 受约束提案门禁**四段式架构。

<figure style="display:block">
  <a href="{{ '/images/math-code/pipeline-architecture.svg' | relative_url }}"><img src="{{ '/images/math-code/pipeline-architecture.svg' | relative_url }}" width="1120" height="740" loading="lazy" style="display:block;max-width:100%;height:auto;border-radius:10px" alt="数学与代码数据合成、分层过滤与受约束优化闭环架构图：从知识目录与版本化规格，经数学合成、类 KodCode 代码生成、保语义改写三条解耦链路，进入 F0–F6 成本递增式质量漏斗，再由数据内在评估与受约束提案经冻结金标门禁晋级，连接下游等 Token 续训与能力切片回流。"></a>
  <figcaption>图 1：数学与代码数据生产、分层过滤与受约束自迭代闭环架构（图源：作者依据公开仓库 <code>data_evaluation_loop</code> 与设计文档绘制，清晰区分公开 MVP 已实现环节与生产级扩展环节）。</figcaption>
</figure>

这条流水线在工程上坚持三条不可变与解耦原则：

1. **任务独立可重放**：数学知识点合成（`math_knowledge`）、类 KodCode 代码生成（`code_generation`）与保语义改写（`rewrite`）各自通过版本化 JSON 任务定义驱动，可单独执行和离线重放；`rewrite` 仅依赖已验证父候选并显式记录 `parent_ids` 与 `lineage_group_id`，确保同源改写样本不会跨 train/dev/test 划分泄漏。
2. **公私产物权限分离**：代码任务将公开测试留在候选主记录中，而把更严格的私有测试写入 `private/<candidate_id>.json` 并设置 `0600` 文件权限，公开记录只保留 `private_test_set_hash`，防止私测泄漏进普通 SFT 训练语料。
3. **硬门控不可被语义分覆盖**：先跑零模型调用的确定性检查与静态/执行校验，任一硬失败直接短路拒绝，不进入后续小模型或大模型 Judge；由此把昂贵的 LLM 审核预算集中在结构合法、逻辑可疑的样本区间。

## 核心数据策略：方法机制与对照设计

围绕退火阶段数学与代码数据生产中的四个关键分歧点，下表拆分了各自的竞争解释、对照方法及公开证据与实践边界：

<div class="table-scroll" markdown="1">

| 策略决策 | 可区分的解释 | 方法与对照设计 | 公开对照 / 实践观察与取舍 |
| --- | --- | --- | --- |
| 知识点组合与投票 | 收益可能来自贴合薄弱组合的样本结构，也可能只是训练量增加 | 从教材/问答抽取带前置关系与求解操作的知识点目录，组合出题后对多候选答案归一化投票，并在固定总 token 预算与域配比下对照常规采样。 | 公开等预算对照见 [arXiv:2606.28471v1 表 33](https://arxiv.org/html/2606.28471v1)：MATH500 `pass@128` 由 **77.20%** 升至 **81.00%**，AIME 2025/2026 均由 **6.67%** 升至 **26.67%**。多个模型仍可能一致答错，故投票后保留质量复查；单拆合成与投票的独立收益尚待逐环节消融。 |
| PRM vs LLM 整题过滤 | 步骤级奖励（PRM）易对局部格式/写法敏感，整题 Judge 更关注题意一致与推导完整；两者在误删好题与漏留坏题上表现不同 | 在人工标注质检集上比较两者识别低质量样本的 Precision 与 Recall，重点核查坏样本召回率与跨领域阈值漂移。 | **个人工程观察（无配套公开评测表）**：在人工质检抽样比较中，步骤级打分对局部排版与格式扰动更敏感，因此实践中倾向采用 LLM 整题质量判断并按数学/代码分别校准阈值；两者的量化精确率、召回率与校准误差仍待在冻结公开质检集上复核。 |
| 代码审查与沙箱校验 | 文本看似合理的代码仍可能调用不存在的库、运行超时、遗漏边界条件或返回模板占位符 | 公开 MVP 先做 Python AST 解析、入口函数存在性与公私测完整性检查；生产级校验接入禁网、只读文件系统、限 CPU/内存/墙钟时间的隔离沙箱，按执行错误、超时与边界失败分类复盘。 | 将稳定复现的失败模式反哺过滤规则与定向补样；公开仓库严禁在宿主机直接执行未信任代码，生产级隔离沙箱执行与变异测试在外部环境运行，各类代码过滤的独立训练收益仍有待分别估计。 |
| 保语义改写派生 | 改写可扩充语言、风格与表达多样性，但容易悄悄改动数值条件或参考答案，引入隐性错题 | 把改写定义为带不变量的派生任务：仅改声明的风格/语言/叙述视角，确定性校验锁定参考答案、原解答与正则提取的数值字面量一致，并绑定血缘组。 | 相比直接从零重生成，保语义改写把验证重心集中在约束对齐与防重复；公开 MVP 已通过离线单测校验答案与数值不变量，复杂语义等价的 Round-trip 复验属于后续扩展。 |

</div>

<details>
<summary>展开工程细节：分层质量漏斗（F0–F6）与防过拟合的六套隔离评估集</summary>

<p>在完整设计规范（见仓库 <a href="https://github.com/Ben3892/data_evaluation_loop/blob/main/docs/CLOSED_LOOP_IMPLEMENTATION_DESIGN_zh.md">实施设计文档</a>）中，质量过滤按单位成本从低到高分为七层，并把数据内在质量分（<code>quality_score</code>）与训练实验观察到的模型收益（<code>utility_score</code>）严格分字段保存：</p>

<ul>
  <li><strong>F0–F2（零模型硬规则）</strong>：Schema、必填字段、占位符与泄漏检测（<code>TODO</code> / <code>TBD</code> / 拒答模板），以及精确去重、MinHash/Embedding 近重复和保留 Benchmark 指纹污染隔离。</li>
  <li><strong>F3（任务确定性验证）</strong>：数学侧检查参考答案与符号/数值约束等价（表达式解析须设函数白名单、禁止 <code>eval</code>）；代码侧检查 AST、入口函数与隔离沙箱测试通过率。任一硬失败直接 <code>REJECT</code>，后续分数不可覆盖。</li>
  <li><strong>F4（紧凑小模型多维打标）</strong>：不只输出单标量好坏，而是给出 <code>accept_probability</code>（默认阈值 <code>0.7</code>）、正确性风险、缺条件、答案泄漏与难度估计；在建立校准数据阶段，所有通过 F3 的样本同时经过 F4 与 F5，避免未校准级联引入盲区。</li>
  <li><strong>F5–F6（大模型整题 Judge 与决策器）</strong>：盲化生成模型身份，要求 Judge 对每个问题引用局部字段证据（<code>evidence</code>），输出 <code>accept / reject / review</code> 与 <code>hard_fail</code>，并按验证强度划分质量层级（<code>verified_gold_like</code> / <code>verified_synthetic</code> / <code>judge_only</code> / <code>review_required</code>），避免把原始 Judge 浮点分直接当作 token loss 权重。</li>
</ul>

<p>为防止过滤器或 Prompt 优化器向人工金标集过拟合，评估数据按权限拆分为六套隔离集合：<code>filter_gold_train</code>（小模型开发）、<code>filter_gold_calibration</code>（仅阈值与校准器可见）、<code>filter_gold_test</code>（冻结泛化测试）、<code>optimizer_dev</code>（Prompt 候选筛选）、<code>rolling_promotion_test</code>（限次晋级门禁，仅返回预注册指标）与 <code>final_holdout</code>（周期性最终审计）。</p>

</details>

## 退火阶段的数据质量治理与等 Token 验证

退火与持续预训练阶段常见两种失真：一是只增加新数据量而不固定总 token 预算，把规模红利误算成质量提升；二是用单一标量质量分一刀切丢弃样本，把「表面有格式噪点但含高价值推导的文本」误杀，却放过了「格式干净但信息浅薄的模板文本」。

### 从非指令语料到监督密度门控

在 [arXiv:2606.28471v1 §3.3](https://arxiv.org/html/2606.28471v1) 的数据侧框架中，原始语料不只按主题域划分，而是沿 **内容世界（Content World）→ 语篇结构（Discourse Structure）→ 操作机会（Operation Opportunity）→ 监督密度（Supervision Density）** 四层刻画。其中监督密度采用**顺序双门控**：先由洁净度拆解噪声类型（导航模板、格式残留、OCR 损坏）并独立判断底层可学信号（`learnable_signal`），再评估知识密度分数。这种解耦让不同问题对应不同治理动作——模板噪声主导的来源走源级过滤，表面有轻度格式噪点但逻辑完整的数学/技术文档走清洗修复，而格式干净但内容空洞的语料则直接降权或剔除。

### 等 Token 对照能控制什么、还控制不了什么？

在等 Token 对照实验中，我们固定同一个热启 checkpoint、总续训 token 数、各领域混合比例以及优化器与学习率计划，只替换目标候选池或过滤/采样策略。需要诚实指出的是：**固定总 token 预算只能消除训练量差异，入选样本的题型分布、难度分布和簇内重复率仍可能同时变化**。

因此，更严格的下一轮过滤 A/B 应当遵循三步校验：

1. **冻结候选池版本（`CandidatePoolVersion`）**：新旧过滤器在同一批已落盘候选上对照，不混入重新采样生成的新样本，上游更换过滤提示词前先在人工金标集上复查误删率与漏留率。
2. **同配额对照**：在候选池内固定题型、难度与语义簇上限，避免新过滤器因悄悄改变题目难度分布而制造虚假收益。
3. **机制一致性检验**：同时观察数据侧目标错误类型的发生率下降，与训练后学生在对应独立能力切片上的准确率提升；只有两侧同向变化，才把收益更具体地归因于该次过滤或合成改动。

## 数据任务闭环优化：内在产率与有界单纯形投影

当数据生产进入多轮迭代时，如何根据每轮过滤后的错误分布调整生成提示词和三类生成任务的调用预算，同时避免大语言模型优化器「一步改崩基线」或把全部预算押注到单一简单任务？公开仓库通过两个确定性约束机制来控制迭代风险。

### 1. 按独立任务统计内在产率

直觉上，总接受率上升可能只是因为生成器把预算挪去了最容易通过的模板题，掩盖了高价值难题的生成失败。`DataQualityEvaluator` 按单个生成任务分别统计有效产率与最终接受产率，并将拒绝原因按 `generation:*` 与 `quality:*` 拆开追踪：

<div markdown="0" style="overflow-x:auto;padding:0.35em 0">
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><msub><mrow><mi mathvariant="normal">V</mi><mi mathvariant="normal">a</mi><mi mathvariant="normal">l</mi><mi mathvariant="normal">i</mi><mi mathvariant="normal">d</mi><mi mathvariant="normal">Y</mi><mi mathvariant="normal">i</mi><mi mathvariant="normal">e</mi><mi mathvariant="normal">l</mi><mi mathvariant="normal">d</mi></mrow><mi>t</mi></msub><mo>=</mo><mfrac><msubsup><mi>N</mi><mi>t</mi><mrow><mi mathvariant="normal">v</mi><mi mathvariant="normal">a</mi><mi mathvariant="normal">l</mi><mi mathvariant="normal">i</mi><mi mathvariant="normal">d</mi></mrow></msubsup><msubsup><mi>N</mi><mi>t</mi><mrow><mi mathvariant="normal">g</mi><mi mathvariant="normal">e</mi><mi mathvariant="normal">n</mi></mrow></msubsup></mfrac><mo>,</mo><mspace width="2em"></mspace><msub><mrow><mi mathvariant="normal">A</mi><mi mathvariant="normal">c</mi><mi mathvariant="normal">c</mi><mi mathvariant="normal">e</mi><mi mathvariant="normal">p</mi><mi mathvariant="normal">t</mi><mi mathvariant="normal">Y</mi><mi mathvariant="normal">i</mi><mi mathvariant="normal">e</mi><mi mathvariant="normal">l</mi><mi mathvariant="normal">d</mi></mrow><mi>t</mi></msub><mo>=</mo><mfrac><msubsup><mi>N</mi><mi>t</mi><mrow><mi mathvariant="normal">a</mi><mi mathvariant="normal">c</mi><mi mathvariant="normal">c</mi><mi mathvariant="normal">e</mi><mi mathvariant="normal">p</mi><mi mathvariant="normal">t</mi></mrow></msubsup><msubsup><mi>N</mi><mi>t</mi><mrow><mi mathvariant="normal">g</mi><mi mathvariant="normal">e</mi><mi mathvariant="normal">n</mi></mrow></msubsup></mfrac></mrow></semantics></math>
</div>

其中 `N_gen` 为任务 `t` 成功产出候选对象的条数，`N_valid` 为通过生成端结构与不变量检查的条数，`N_accept` 为最终通过确定性检查、小模型阈值与大模型 Judge 联合门禁的条数。

### 2. 受边界与步长约束的生成预算投影

直觉上，大模型规划器（`MixturePlanner`）可以结合 `evaluation.json` 中的拒绝原因提出新的生成任务调用权重 `w̃`，但直接采纳模型原始输出可能出现权重和不为 1、单轮跳变过大或把某类任务压到零的风险。因此仓库在 `project_bounded_simplex` 中先按任务安全上下界与单步最大变化量 `Δ_max` 构造可行区间 `[lᵢ, uᵢ]`，再把原始提案权重投影回有界概率单纯形：

<div markdown="0" style="overflow-x:auto;padding:0.35em 0">
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mtable><mtr><mtd columnalign="left" style="text-align: left"><msub><mi>l</mi><mi>i</mi></msub><mo>=</mo><mo>max</mo><mrow><mo stretchy="true" form="prefix">(</mo><msubsup><mi>w</mi><mi>i</mi><mo>min</mo></msubsup><mo>,</mo><mspace width="0.167em"></mspace><msubsup><mi>w</mi><mi>i</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>t</mi><mo stretchy="true" form="postfix">)</mo></mrow></msubsup><mo>−</mo><msubsup><mi>Δ</mi><mi>i</mi><mo>max</mo></msubsup><mo stretchy="true" form="postfix">)</mo></mrow></mtd></mtr><mtr><mtd columnalign="left" style="text-align: left"><msub><mi>u</mi><mi>i</mi></msub><mo>=</mo><mo>min</mo><mrow><mo stretchy="true" form="prefix">(</mo><msubsup><mi>w</mi><mi>i</mi><mo>max</mo></msubsup><mo>,</mo><mspace width="0.167em"></mspace><msubsup><mi>w</mi><mi>i</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>t</mi><mo stretchy="true" form="postfix">)</mo></mrow></msubsup><mo>+</mo><msubsup><mi>Δ</mi><mi>i</mi><mo>max</mo></msubsup><mo stretchy="true" form="postfix">)</mo></mrow></mtd></mtr></mtable></semantics></math>
</div>

<div markdown="0" style="overflow-x:auto;padding:0.35em 0">
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><msup><mi>w</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>t</mi><mo>+</mo><mn>1</mn><mo stretchy="true" form="postfix">)</mo></mrow></msup><mo>∈</mo><mrow><mo stretchy="true" form="prefix">{</mo><mi>w</mi><mo>:</mo><munder><mo>∑</mo><mi>i</mi></munder><msub><mi>w</mi><mi>i</mi></msub><mo>=</mo><mn>1</mn><mo>,</mo><mspace width="0.333em"></mspace><msub><mi>l</mi><mi>i</mi></msub><mo>≤</mo><msub><mi>w</mi><mi>i</mi></msub><mo>≤</mo><msub><mi>u</mi><mi>i</mi></msub><mspace width="0.333em"></mspace><mo>∀</mo><mi>i</mi><mo stretchy="true" form="postfix">}</mo></mrow></mrow></semantics></math>
</div>

在公开仓库的默认 `v1` 配置中，三类生成任务的初始权重、可行区间与单步上限分别为：`math_knowledge`（`0.40`，`[0.15, 0.70]`，`max_delta=0.15`）、`code_generation`（`0.35`，`[0.15, 0.70]`，`max_delta=0.15`）与 `rewrite`（`0.25`，`[0.05, 0.50]`，`max_delta=0.10`）。同样，Prompt 优化器（`PromptOptimizer`）只能改动任务声明的 `editable_fields`（`system_prompt`、`user_prompt`、`parameters`），输出带内容哈希后缀的候选定义（`v1.candidate.<hash8>`），严禁自动覆写线上基线，必须经离线夹具与人工复核后再晋级。

## 公开实现模块地图与验证边界

上述数据侧闭环的最小可运行实现（Data-only MVP）已开源在 [`data_evaluation_loop`](https://github.com/Ben3892/data_evaluation_loop)（Python 3.9+ 标准库即可运行核心数据命令，支持 `OpenAICompatibleClient` 在线调用与 `ReplayLLMClient` 完全离线确定性重放），核心模块与文件映射如下：

<div class="table-scroll" markdown="1">

| 环节 | 核心模块 | 职责与当前已验证能力 |
| --- | --- | --- |
| 任务注册与契约 | [registry.py](https://github.com/Ben3892/data_evaluation_loop/blob/main/data_synthetic_pipeline/registry.py) · [models.py](https://github.com/Ben3892/data_evaluation_loop/blob/main/data_synthetic_pipeline/models.py) | 管理 `task_definitions/` 下 8 份版本化 JSON 定义、严格双花括号模板渲染、内容哈希 `definition_id` 与不可变候选数据结构。 |
| 知识目录抽取 | [knowledge_extraction.py](https://github.com/Ben3892/data_evaluation_loop/blob/main/data_synthetic_pipeline/knowledge_extraction.py) | 独立于出题步骤，从来源文本抽取带前置知识、求解操作与 `[1, 5]` 难度区间的 `KnowledgePoint`。 |
| 三类独立生成 | [math_knowledge.py](https://github.com/Ben3892/data_evaluation_loop/blob/main/data_synthetic_pipeline/tasks/math_knowledge.py) · [code_generation.py](https://github.com/Ben3892/data_evaluation_loop/blob/main/data_synthetic_pipeline/tasks/code_generation.py) · [rewrite.py](https://github.com/Ben3892/data_evaluation_loop/blob/main/data_synthetic_pipeline/tasks/rewrite.py) | 分别执行知识点覆盖校验、Python AST/入口函数静态解析与公私测分离、父样本答案与数值字面量不变量校验及血缘绑定。 |
| 分层质量过滤 | [quality.py](https://github.com/Ben3892/data_evaluation_loop/blob/main/data_synthetic_pipeline/quality.py) | 确定性硬检查短路 → `QualityFilterTask` 串联小模型标签器（默认阈值 `0.7`）与大模型整题 Judge。 |
| 内在评估与存储 | [evaluation.py](https://github.com/Ben3892/data_evaluation_loop/blob/main/data_synthetic_pipeline/evaluation.py) · [storage.py](https://github.com/Ben3892/data_evaluation_loop/blob/main/data_synthetic_pipeline/storage.py) | 按任务聚合有效率/接受率与拒绝原因分布；`RunStore` 落盘 `executions.jsonl`、`0600` 权限私测、`quality.jsonl` 与审计事件。 |
| 受约束提案 | [optimization.py](https://github.com/Ben3892/data_evaluation_loop/blob/main/data_synthetic_pipeline/optimization.py) · [cli.py](https://github.com/Ben3892/data_evaluation_loop/blob/main/data_synthetic_pipeline/cli.py) | `PromptOptimizer` 强约束 `editable_fields`；`MixturePlanner` 通过有界单纯形投影约束生成预算；统一 CLI 支持离线夹具全链路重放。 |

</div>

### 明确边界与下一步计划

为了不把开源契约测试混同为生产或训练因果结论，当前实现与论文验证边界明确划分如下：

- **离线可验证范围**：公开仓库通过离线响应夹具与单元测试（含生成不变量、硬失败短路、两级联合门禁、Prompt 白名单限制与有界单纯形投影检查）验证了数据任务接口与状态落盘契约。
- **尚未在开源仓库内实现的生产环节**：代码校验目前仅在宿主机做 Python AST 与入口函数静态检查，**不执行未信任代码**，生产级正确性验证仍需接入禁网、只读文件系统与资源限额的隔离沙箱；数学 MVP 目前做结构与参考答案存在性检查，独立符号/数值求解器（如受限 SymPy 验证）属于下一阶段，不能用大模型 Judge 高分替代确定性校验。
- **与外部训练流水线的边界**：本仓库的数据侧闭环不修改训练框架代码，也不根据训练 loss 在线改写训练配比。论文 `arXiv:2606.28471v1` §4.2 的等 Token 续训对照在外部持续预训练流水线上完成，且该对照检验的是「操作组合诊断 + 定向采样」整组方案；把知识点合成、多答案投票、PRM 与 LLM 整题过滤的独立贡献分别拆解，仍需在冻结候选池与统一公开质检集上继续补测。

相关工作与代码：[能力诊断与题级评测闭环]({{ '/portfolio/evaluation-diagnosis-loop/' | relative_url }}) · [预印本摘要（arXiv:2606.28471v1）]({{ '/publication/data-and-evaluation-closed-loop/' | relative_url }}) · [论文原文（arXiv HTML）](https://arxiv.org/html/2606.28471v1) · [公开仓库](https://github.com/Ben3892/data_evaluation_loop) · [实施设计文档](https://github.com/Ben3892/data_evaluation_loop/blob/main/docs/CLOSED_LOOP_IMPLEMENTATION_DESIGN_zh.md)
