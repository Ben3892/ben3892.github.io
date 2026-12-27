---
title: "搜索 Agent 多跳推理数据合成"
collection: portfolio
permalink: /portfolio/search-agent-data-synthesis/
published: true
order: 3
period: "2026.06 — 至今"
project_type: "SEARCH AGENT"
repository_url: "https://github.com/Ben3892/search_agent_environment"
project_status: "已提供离线检索、重排与页面访问接口；端到端待验证"
role: "检索环境 · 数据构造 · 能力拆解"
stack:
  - Wikipedia
  - BM25
  - FAISS
  - Qwen3-Embedding
  - Reranking
  - Entity Graph
excerpt: "基于 Wikipedia 离线混合检索环境，以 4 态信念状态机将多跳搜索拆解为 5 类可门控的原子能力任务。离线检索、重排与页面访问接口已开源，轨迹合成与端到端评测待目标环境验证。"
author_profile: true
share: false
comments: false
read_time: false
---

## 为什么多跳搜索不能只靠后训练 SFT 硬学？

长程多跳搜索要求模型在多轮交互中持续拆解隐含实体、提出有效查询、在长网页中定位分散证据，并根据新证据修正或推翻已有假设。如果跳过中训练（Mid-training）前置积累，直接把冗长的端到端搜索轨迹送入后训练 SFT，往往同时遭遇两类耦合瓶颈：一是底层模型缺乏稳定的状态维护与查询规划先验，二是离线检索噪声与模型推理失误混杂在一起，导致无法定位失败究竟发生在召回、阅读还是规划环节。

要把多跳搜索能力拆解为可诊断、可课程化的数据流水线，需要同时解决三个问题：
1. **可控可审计的离线检索环境**：检索结果可复现，并能区分词法召回、稠密召回与重排各自的贡献；
2. **抗单跳绕过的多跳数据合成**：基于实体关系图组织分散在多篇文档中的证据链，并用离线检索召回率对合成查询做质量门控；
3. **细粒度原子能力拆解与分阶段评测**：通过 4 态信念状态机把完整搜索轨迹切分为 5 类可独立监督的原子任务，先在 Mid-training 验证单能力，再衔接 SFT 与在线 [BrowseComp](https://arxiv.org/abs/2504.12516) 端到端评测。

**实现与验证边界说明**：开源仓库 [search_agent_environment](https://github.com/Ben3892/search_agent_environment) 已提供离线混合检索、精排与页面访问服务（`/search`、`/search_chunks`、`/visit`）及本地 Mock 冒烟测试脚本；实体关系图多跳采样、5 类原子任务课程中训练及 BrowseComp 端到端评测已完成系统设计，尚待在目标 GPU 环境上完成全链路验证（本文不虚构任何未实测的召回率或端到端评测提升）。

## 系统总览：从离线混合检索到原子能力课程化

整体系统分为四个衔接阶段：**已开源的 Wikipedia 离线混合检索底座**支撑上游多跳数据合成与离线 Recall 质控，再经 **4 态信念状态标注**拆出 **5 类原子能力样本**，进入 **Mid-training 原子能力验收 → 后训练 SFT → BrowseComp 端到端评测** 的两阶段闭环：

<figure style="display:block">
  <a href="{{ '/images/search-agent/architecture-state.svg' | relative_url }}"><img src="{{ '/images/search-agent/architecture-state.svg' | relative_url }}" loading="lazy" style="display:block;max-width:100%;height:auto;border-radius:8px" alt="搜索 Agent 多跳推理数据合成与离线检索架构：阶段 1 为已开源的 Wikipedia 离线混合检索环境（bm25s、FAISS IVF65536 SQ8、Qwen3-Embedding/Reranker 与 FastAPI 接口）；阶段 2-4 为设计中的实体图多跳采样、4 态信念状态机、5 类原子能力任务与两阶段评测闭环。"></a>
  <figcaption>图 1：搜索 Agent 多跳推理数据合成架构与开源边界总览（图源：作者绘制的系统架构示意图，非论文实验图）。阶段 1 已在 search_agent_environment 开源，阶段 2–4 为设计方案，待目标环境验证。</figcaption>
</figure>

## 离线混合检索环境：代码级架构与工程参数

检索环境决定了多跳数据合成的可复现性与吞吐上限。[search_agent_environment](https://github.com/Ben3892/search_agent_environment)（以下源码链接均锁定至当前公开提交 [`bdcdaab`](https://github.com/Ben3892/search_agent_environment/tree/bdcdaab)）围绕本地 Wikipedia 分块语料，实现了「词法 + 稠密双路召回 → 合并去重 → 生成式重排 → 文档/段落/页面访问」的完整离线服务。

### 1. 语料 Schema 与向量化启动期文档索引

语料支持 `.jsonl` 与 `.parquet` 两种格式，每行对应一个 Wikipedia passage/chunk，核心字段包括 `retrieval_text`（供编码、BM25 与精排，必需）、`display_text`（展示文本，缺失时回退到 `retrieval_text`）、`wikipedia_id`（跨 chunk 文档聚合与去重主键）、`wikipedia_title`（用于生成标准 Wikipedia URL 并在 `/visit` 时反查）、`chunk_id` 与 `chunk_index`（文档内拼接顺序）。

面对千万级 chunk 的 Wikipedia 语料，服务启动时的两个典型瓶颈是重复加载语料与按文档逐组排序。代码在两个位置做了针对性优化：
- **单份 DataFrame 内存复用**：[`retrieval_server.py`](https://github.com/Ben3892/search_agent_environment/blob/bdcdaab/src/search_agent_environment/retrieval_server.py) 使用 `pd.read_parquet(..., engine='pyarrow', use_threads=True)` 一次性列式加载语料；[`retrieval_rerank_server.py`](https://github.com/Ben3892/search_agent_environment/blob/bdcdaab/src/search_agent_environment/retrieval_rerank_server.py) 在构建文档索引时直接复用检索器已加载的 DataFrame，避免双倍内存占用与二次解析。
- **向量化 `DocumentIndex` 构建**：`DocumentIndex` 通过 `pd.factorize` 将字符串 `wikipedia_id` 映射为整型编码，再以 `np.lexsort((chunk_index, doc_code))` 与 `np.split` 在单次向量化排序中建立 `wikipedia_id → 有序 chunk 索引列表` 与 `wikipedia_title → wikipedia_id` 两张内存映射表，避开逐文档 Python 排序与单行随机 Arrow 读取开销。

### 2. BM25 + FAISS GPU 量化索引混合召回

离线建库与在线召回在 [`index_builder.py`](https://github.com/Ben3892/search_agent_environment/blob/bdcdaab/src/search_agent_environment/index_builder.py) 与 [`retrieval_server.py`](https://github.com/Ben3892/search_agent_environment/blob/bdcdaab/src/search_agent_environment/retrieval_server.py) 中分为词法与稠密两条并行链路：

- **词法召回（`bm25s`）**：基于纯 Python 库 `bm25s` 构建英文停用词分词索引并持久化至 `$INDEX_DIR/bm25/`；在线以 `mmap=True` 加载，`BM25Retriever._batch_search` 对整批查询执行向量化批量评分（`n_threads=64`），避免逐条 Python 循环拖慢 GPU 侧。
- **稠密编码与指令前缀一致性**：默认采用 [Qwen3-Embedding](https://arxiv.org/abs/2506.05176)（`Qwen/Qwen3-Embedding-0.6B`，[模型仓库](https://github.com/QwenLM/Qwen3-Embedding)），自动推断 `last_token` pooling（左侧填充并检查 `attention_mask[:, -1]`，防止右填充批次静默读取 padding 状态）并做 L2 归一化，使 FAISS 内积度量（`METRIC_INNER_PRODUCT`）等价于余弦相似度。远程建库函数 `encode_batch_via_sglang` 与在线 `SglangEncoder.encode` 共用 `_apply_encoder_prefix`，本地 `Encoder.encode` 则内联实现等价前缀规则：文档侧不加前缀，查询侧统一拼接 `Instruct: Given a web search query, retrieve relevant passages that answer the query\nQuery: ...`，防止建库与查询表征漂移。推荐脚本 [`build_index_sglang.sh`](https://github.com/Ben3892/search_agent_environment/blob/bdcdaab/src/search_agent_environment/build_index_sglang.sh) 通过 SGLang `/v1/embeddings` 以 `batch_size=512`、64 路并发与 `max_length=1024` 批量编码语料。
- **FAISS 量化索引与 GPU 并发微合批**：面向大规模语料，默认采用 `IVF65536,SQ8`（标量量化降低显存占用；小语料测试可用 `Flat`）。建库时 `_get_train_vectors` 按 FAISS 每聚类中心至少 ~39 条样本的经验自动抽样 `max(40 × nlist, 1_000_000)` 条向量训练粗量化器，避免多卡分片 k-means 显存溢出。在线部署采用 `index_cpu_to_all_gpus`（`useFloat16=True, shard=True`），并针对两项 FAISS GPU 常见工程隐患做了显式处理：
  1. *分片 `nprobe` 透传*：在克隆到 GPU 前先设置 CPU 侧 `nprobe`，并在多卡分片后通过 `ParameterSpace` 回退到逐分片 `downcast_index` + `setNumProbes` 写回与读回校验，避免 `IVF65536` 静默退化为 `nprobe=1`（默认服务脚本 [`retrieval_rerank_server.sh`](https://github.com/Ben3892/search_agent_environment/blob/bdcdaab/src/search_agent_environment/retrieval_rerank_server.sh) 配置 `nprobe=2048`、`hybrid_bm25_topk=200`、`hybrid_dense_topk=200`）。
  2. *单线程微合批队列*：FAISS GPU `search()` 非线程安全；`DenseRetriever._batch_search_worker` 未采用粗粒度互斥锁串行化单条查询，而是用专用工作线程在 `20ms` 窗口（最多 `256` 批次项）内将并发请求合并为一次大矩阵 `index.search(embs, k=max_k)` 后再按各请求 `k_i` 切片返回，在满足线程安全的同时提升 GPU 利用率。
- **双路并行合并与来源可观测性**：`HybridRetriever` 使用 2 线程 `ThreadPoolExecutor` 并发派发整批 BM25 与 Dense 查询，按文档 `id` 或 `retrieval_text` 的 MD5 去重合并；支持单次请求覆盖 `bm25_topk_retrieval` / `dense_topk_retrieval`，并支持 `debug_retriever_sources=true` 返回合并前两路各自的原始文档排名，便于离线诊断召回缺口。

### 3. SGLang 部署与 Qwen3-Reranker 的 Yes/No 概率精排

完整服务通过 [`run_all_sglang.sh`](https://github.com/Ben3892/search_agent_environment/blob/bdcdaab/src/search_agent_environment/run_all_sglang.sh) 协同拉起三个进程：SGLang Embedding 服务（默认端口 `30001`，开启 `--is-embedding`）、SGLang Reranker 服务（默认端口 `30002`，不加 `--is-embedding` 并传入 `--disable-radix-cache` 关闭 Radix Cache）以及 FastAPI 主服务（端口 `8000`）。

在 [`rerank_server.py`](https://github.com/Ben3892/search_agent_environment/blob/bdcdaab/src/search_agent_environment/rerank_server.py) 的 `SglangCrossEncoder` 实现中，我们绕开了一个实际的框架兼容问题：SGLang `>=0.4.9` 的 `/v1/rerank` 路由在遇到自定义 `query`/`document` 角色模板时，因请求校验仅接受标准聊天角色，会导致模板字段无法解析、所有候选返回相同常数分数。因此，`SglangCrossEncoder` 直接按 `Qwen3-Reranker` 的原生格式拼装系统裁判指令、`<Instruct>/<Query>/<Document>` 与 `<think></think>` 后缀，并发（默认 32 路，配合服务端连续批处理）调用 `/v1/completions`（`max_tokens=1, temperature=0.0, logprobs=20`），从首个输出 token 的 `top_logprobs` 中提取 `yes` 与 `no` 的对数概率，经数值稳定的二分类 Softmax 得到相关性分数（与本地 `Qwen3CrossEncoder` 数学等价）：

<div markdown="0" style="overflow-x:auto;padding:0.35em 0">
<math display="block" xmlns="http://www.w3.org/1998/Math/MathML"><semantics><mrow><mi>s</mi><mrow><mo stretchy="true" form="prefix">(</mo><mi>q</mi><mo>,</mo><mi>d</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>=</mo><mfrac><mrow><mo>exp</mo><mrow><mo stretchy="true" form="prefix">(</mo><msub><mo>ℓ</mo><mtext>yes</mtext></msub><mo>−</mo><mi>m</mi><mo stretchy="true" form="postfix">)</mo></mrow></mrow><mrow><mo>exp</mo><mrow><mo stretchy="true" form="prefix">(</mo><msub><mo>ℓ</mo><mtext>yes</mtext></msub><mo>−</mo><mi>m</mi><mo stretchy="true" form="postfix">)</mo></mrow><mo>+</mo><mo>exp</mo><mrow><mo stretchy="true" form="prefix">(</mo><msub><mo>ℓ</mo><mtext>no</mtext></msub><mo>−</mo><mi>m</mi><mo stretchy="true" form="postfix">)</mo></mrow></mrow></mfrac><mo>,</mo><mspace width="1em"></mspace><mi>m</mi><mo>=</mo><mo>max</mo><mrow><mo stretchy="true" form="prefix">(</mo><msub><mo>ℓ</mo><mtext>yes</mtext></msub><mo>,</mo><msub><mo>ℓ</mo><mtext>no</mtext></msub><mo stretchy="true" form="postfix">)</mo></mrow></mrow></semantics></math>
</div>

### 4. FastAPI 接口契约与源码模块映射

三个面向 Agent 的主接口均返回分阶段耗时统计：`/search` 与 `/search_chunks` 内置空白查询容错（跳过空白 query 返回空列表，避免 SGLang 400 中断整批）并记录 `retrieval_time`、`rerank_time`、`pipeline_time`、`format_time`、`total_time`；`/visit` 对非法或未命中的 Wikipedia URL 容错返回空列表，并记录 `lookup_time`、`rerank_time`、`format_time`、`total_time`：

| 接口路由 | 典型输入参数 | 内部处理管线 | 返回结构与诊断能力 |
| --- | --- | --- | --- |
| `POST /search` | `queries`、`topk`、`topk_retrieval`、`snippet_char_len` | 双路混合粗召 → 精排（可用 flag 跳过）→ 按 `wikipedia_id` 保留最高分 passage 去重 → 拼接全文并截断 | 返回去重文档摘要、URL、得分与去重数；开启 `debug_retriever_sources` 可回传合并前 BM25/Dense 原始文档序 |
| `POST /search_chunks` | `queries`、`topk`、`topk_retrieval`、`return_scores` | 双路混合粗召 → 精排（可用 flag 跳过）→ 不做文档去重，按得分全局降序输出 chunk | 返回 `passage_id`（`doc:chunk`）、chunk 正文与 URL，允许同一长文贡献多个高相关证据段 |
| `POST /visit` | `items`（含 `url` 与 `query`）、`topk` | 解析 Wikipedia URL 标题（非法或未命中返回空列表）→ 查 `DocumentIndex` 取出该文全部 chunk → 始终经重排器按 `query` 精排 | 返回目标页面内最相关的 `topk` 个片段，模拟 Agent 点开网页并围绕子问题精读 |
| `POST /retrieve_rerank` | `queries`、`topk_retrieval`、`topk_rerank` | 兼容早期批量召回与精排接口 | 返回重排后的原始段落列表与分阶段耗时 |

核心模块与开源仓库文件映射如下（均指向提交 `bdcdaab`）：

| 工程环节 | 公开源码入口 | 关键实现要点 |
| --- | --- | --- |
| 离线索引构建 | [index_builder.py](https://github.com/Ben3892/search_agent_environment/blob/bdcdaab/src/search_agent_environment/index_builder.py) · [build_index_sglang.sh](https://github.com/Ben3892/search_agent_environment/blob/bdcdaab/src/search_agent_environment/build_index_sglang.sh) | `bm25s` 建库、多卡本地或 SGLang 64 并发编码、自动子采样训练 `IVF65536,SQ8`、`.memmap` 向量持久化 |
| 双路混合召回 | [retrieval_server.py](https://github.com/Ben3892/search_agent_environment/blob/bdcdaab/src/search_agent_environment/retrieval_server.py) | `SglangEncoder` 前缀对齐、`BM25Retriever` 批量检索、`DenseRetriever` 20ms 微合批与分片 `nprobe` 校验、`HybridRetriever` 并行合并与 LRU `QueryCache` |
| 生成式重排服务 | [rerank_server.py](https://github.com/Ben3892/search_agent_environment/blob/bdcdaab/src/search_agent_environment/rerank_server.py) | 本地 `Qwen3CrossEncoder` 与远程 `SglangCrossEncoder`（`/v1/completions` `yes/no` logprobs 并发打分 + `RerankCache`） |
| 主 API 与文档索引 | [retrieval_rerank_server.py](https://github.com/Ben3892/search_agent_environment/blob/bdcdaab/src/search_agent_environment/retrieval_rerank_server.py) · [retrieval_rerank_server.sh](https://github.com/Ben3892/search_agent_environment/blob/bdcdaab/src/search_agent_environment/retrieval_rerank_server.sh) | 向量化 `DocumentIndex`、`/search` `/search_chunks` `/visit` 契约、单边 topk 覆盖与来源调试输出 |
| 一键部署与冒烟验证 | [run_all_sglang.sh](https://github.com/Ben3892/search_agent_environment/blob/bdcdaab/src/search_agent_environment/run_all_sglang.sh) · [search_agent_smoke.py](https://github.com/Ben3892/search_agent_environment/blob/bdcdaab/tools/search_agent_smoke.py) | 三进程健康检查启动；`--mock` 模式下 CPU 端到端跑通建库与全部三接口契约断言 |

## 实体图采样、4 态信念状态机与多跳拆解示例

有了可复现的离线搜索引擎后，多跳数据合成的核心挑战变成：**如何保证合成问题确实需要多步检索，并把一条长轨迹拆成模型学得会、评测测得准的原子能力？**

在设计方案中，首先结合 Wikipedia 页面超链接与 LLM 关系抽取构建实体关系图 `G = (V, E)`，按跳数与证据分散度采样多跳路径 `π`（要求证据分布在多篇独立文档中，减少单次查询直接命中的捷径），再由合成模型基于路径与证据文档生成问题 `q` 与完整搜索轨迹 `τ`。随后，对轨迹中涉及的每个隐实体与实体关系标注四类信念状态（Belief State）：
- **`null`**：尚未在已检索证据中出现或尚无线索；
- **`hypothesis`**：已有部分线索或提出候选实体，但缺乏直接证据确认；
- **`commit`**：已有检索段落直接证实该实体身份或关系成立；
- **`reject`**：新检索证据明确排除了该候选假设。

### 具体多跳推理示例（Worked Example）

为了直观说明 4 态状态机如何把一条完整轨迹拆解为 5 类原子训练样本，下面给出一个 3 跳 Wikipedia 检索**设计示意样例**（用于展示数据构造机制，非真实模型评测记录）：

> **示例问题 `q`**：2010 年电影《盗梦空间》的导演曾就读于伦敦一所大学并修读英国文学；该校主校区位于伦敦哪个自治市（Borough）？  
> **隐实体链**：`E₁`（导演）→ `E₂`（本科高校）→ `E₃`（主校区所属伦敦自治市）

<figure style="display:block">
  <a href="{{ '/images/search-agent/belief-worked-example.svg' | relative_url }}"><img src="{{ '/images/search-agent/belief-worked-example.svg' | relative_url }}" loading="lazy" style="display:block;max-width:100%;height:auto;border-radius:8px" alt="3 跳多跳推理 Worked Example 示意图：展示 Turn 1 调用 /search 确认导演 Nolan 并产生 UCL/KCL 两个 hypothesis，Turn 2 调用 /visit 将 UCL 转为 commit、KCL 转为 reject，Turn 3 调用 /search_chunks 确认 Camden；下方展示从同一条轨迹拆解出的 T1 至 T5 五类原子训练样本。"></a>
  <figcaption>图 2：3 跳多跳推理设计示意样例（Worked Example）——4 态信念状态流转与 5 类原子能力样本拆解（图源：作者绘制的方法示意图，非实测评测结果）。</figcaption>
</figure>

沿 Turn 1 → Turn 3 的轨迹状态变化如下：
- **Turn 1（`/search` 定位起点并提出候选）**：查询 `"Inception 2010 film director"` 命中 *Inception* 摘要，确认导演为 `Christopher Nolan`（`E₁: null → commit`）；摘要仅提及他在伦敦某高校学习英国文学，未点明校名，状态机将候选高校记为 `E₂ ∈ {UCL, KCL}`（`null → hypothesis`），`E₃` 保持 `null`。
- **Turn 2（`/visit` 站内精排核验，触发证实与证伪分流）**：调用 `/visit` 访问 *Christopher Nolan* 页面并以 `"university English literature"` 精排段落，原文确认他在 University College London（UCL）修读英国文学 → 触发两路状态更新：`UCL` 由 `hypothesis → commit`，干扰候选 `KCL` 由 `hypothesis → reject`，此时 `E₃` 成为唯一未闭合缺口。
- **Turn 3（`/search_chunks` 闭合终态）**：基于压缩后的自然语言状态生成查询 `"UCL main campus London borough"`，命中 *University College London* 段落确认主校区 Bloomsbury 位于 `London Borough of Camden`（`E₃: null → commit`），终止检索并作答。

同一条轨迹经状态标注后，可以无损切分为 **5 类原子能力训练样本**，每类均有独立的输入契约与质量门控：

| 原子任务 | 从本例抽取的输入条件 | 目标输出 | 质量门控与评测方式 |
| --- | --- | --- | --- |
| T1 Belief State Classification | Turn 2 上下文、问题 `q` 与 Turn 1 历史信念（`E₁=commit`, `E₂={UCL,KCL}:hyp`） | 判定最新实体关系状态：`UCL=commit`、`KCL=reject`、`E₃=null` | 与轨迹状态标注逐实体核对分类一致性 |
| T2 状态转移（`null / hyp → commit`） | 仅给 Turn 1 片段与表层线索（“2010 年《盗梦空间》导演”） | 从线索确认并抽取实体 `Christopher Nolan` | 实体确认准确率与证据忠实度校验 |
| T3 状态转移（`hyp → commit / reject`） | Turn 2 `/visit` 段落与匿名化实体描述（“该导演修读英国文学的伦敦高校”） | 对候选逐一输出三态标签：`UCL: verified`、`KCL: reject`（未提及项标 `unverified`） | 三态分类准确率与误确认率（False Commit）检查 |
| T4 Next Focus | 压缩为自然语言的当前状态（已确认 `Nolan/UCL`、已排除 `KCL`、未知 `E₃`） | 输出下一步检索焦点：“确认 UCL 主校区 Bloomsbury 所属的伦敦自治市” | 与后续有效轨迹路径的目标实体一致性核对 |
| T5 Query Reformulation | 同上压缩后的自然语言状态 | 生成可执行搜索语句：`"UCL main campus London borough"` | **离线 Recall 门控**：直接回放至本地 `/search` 验证目标证据文档召回率达标后入库 |

## 质量门控、课程编排与分阶段评测设计

为了避免合成数据混入“依赖参数记忆偷跑”或“在离线索引里根本搜不到”的脏样本，设计在数据入库与模型验收两个环节均引入离线可验证门控：

1. **基于离线检索 Recall 的样本门控**：对每条 T5 Query Reformulation 样本与合成轨迹中的每轮查询，直接回放至本地 `search_agent_environment` 测量目标证据文档（或目标 chunk）的 `Recall@k`；未达到召回阈值的样本予以剔除或触发重写。同时可开启 `debug_retriever_sources=true` 区分召回失败源于词法漏检还是语义漏检，反向指导语料切块或查询改写提示词。
2. **证据忠实度门控**：校验轨迹中每次 `commit` 与 `reject` 状态转移是否均在紧邻的前置 `/search` 或 `/visit` 返回片段中有明确依据，筛除未检索到证据却直接确认答案的“偷看型”轨迹。
3. **按复杂度分层的 Mid-training 课程与两阶段评测**：
   - **课程组织**：按跳数（2 跳 → 3 跳 → 多跳）、是否包含干扰假设（是否触发 `hypothesis → reject` 分流）以及模型在原子任务上的通过率区间，由易到难组织 Mid-training 样本配比；
   - **Stage 1 · Mid-training 原子能力验收（待执行）**：构建与训练集隔离的自建原子能力 Benchmark，分别报告 T1–T5 五项子能力指标（状态分类准确率、误确认率、T5 生成查询在固定离线索引上的 Recall@k），解耦「阅读定位」与「查询规划」各自的短板；
   - **Stage 2 · SFT 后训练与在线端到端评测（待执行）**：在具备原子能力先验的 Mid-training 模型上继续 SFT 学习完整工具交互策略，最终在 [BrowseComp](https://arxiv.org/abs/2504.12516) 上检验长程多跳搜索的端到端准确率。

## 当前开源边界与待验证事项

遵循与本站其他项目一致的证据纪律，下面将**已开源代码**、**已可运行的本地契约检查**与**已设计但尚未在目标环境验证的环节**明确分开列出：

| 环节 | 当前状态 | 可追溯依据与待验证前提 |
| --- | --- | --- |
| 离线混合检索、精排与页面访问接口 | **已实现并开源** | [search_agent_environment](https://github.com/Ben3892/search_agent_environment)（`bdcdaab`）提供 `bm25s` + FAISS 建库、`DocumentIndex`、SGLang Embedding/Reranker 接入及 `/search` `/search_chunks` `/visit` |
| 三接口本地契约冒烟测试 | **已提供脚本** | [tools/search_agent_smoke.py](https://github.com/Ben3892/search_agent_environment/blob/bdcdaab/tools/search_agent_smoke.py) 支持 `--mock` 模式，在 CPU 上完成 3 片段真实 `bm25s` + FAISS `Flat` 建库并断言三接口、空白 query 跳过、文档拼接顺序与 `retriever_debug` 输出 |
| 全量 Wikipedia 语料 GPU 建库与 SGLang 分阶段验收 | **待目标环境验证** | 需 Linux + NVIDIA GPU、本地 `Qwen3-Embedding` / `Qwen3-Reranker` 权重及固定语料快照，完成 `IVF65536,SQ8` 索引吞吐与 BM25/Dense/Rerank 分阶段 Recall 验收 |
| 实体图多跳轨迹合成与 5 类原子任务课程 Mid-training | **方案已设计，待验证** | 依赖大规模离线检索服务与目标基座模型续训资源，尚未产出公开训练曲线或消融指标 |
| 后训练 SFT 与 BrowseComp 端到端评测 | **方案已设计，待验证** | 待 Mid-training 原子能力验收通过后衔接执行，本文不预估或虚构任何端到端得分 |

[开源仓库 search_agent_environment](https://github.com/Ben3892/search_agent_environment) · [主检索重排服务](https://github.com/Ben3892/search_agent_environment/blob/bdcdaab/src/search_agent_environment/retrieval_rerank_server.py) · [索引构建器](https://github.com/Ben3892/search_agent_environment/blob/bdcdaab/src/search_agent_environment/index_builder.py) · [SGLang Yes/No 重排](https://github.com/Ben3892/search_agent_environment/blob/bdcdaab/src/search_agent_environment/rerank_server.py) · [Mock 冒烟测试](https://github.com/Ben3892/search_agent_environment/blob/bdcdaab/tools/search_agent_smoke.py)

<details markdown="1">
<summary>展开延伸阅读：相关研究与形式化背景（Agentic CPT / REDSearcher / LiteResearcher）</summary>

本项目在方法选型上重点参考了三项研究：Agent 能力前置到持续预训练的范式、用图结构复杂度与证据分散度控制多跳难度，以及在模型能力边界附近做课程筛选。

- **[Scaling Agents via Continual Pre-training](https://arxiv.org/abs/2509.13310)** 将 Agent 轨迹引入持续预训练阶段，使模型在后训练之前先建立基础的工具使用与多步搜索能力。这一思路支持本项目在 Mid-training 阶段注入搜索轨迹，而不是仅依赖 SFT 学习完整的 Agent 行为。
- **[REDSearcher: A Scalable and Cost-Efficient Framework for Long-Horizon Search Agents](https://arxiv.org/abs/2602.14234)** 通过图拓扑结构和证据分散度联合控制任务难度，并将知识、规划和函数调用等原子能力前置到 Mid-training。这启发本项目使用实体关系图表示多跳证据链，并通过图上路径采样构造不同难度的问题。
- **[LiteResearcher: A Scalable Agentic RL Training Framework for Deep Research Agent](https://arxiv.org/abs/2604.17931)** 通过协同构建合成任务与本地网页语料，搭建模拟真实搜索动态的本地 Search/Browse 环境；同时将复杂检索任务概括为直接信息获取、聚合、枚举、交叉验证和统计五类原子搜索能力，再按任务难度组织课程式 RL 训练。这启发本项目在图结构之外，进一步从搜索能力类型与训练难度两个维度控制合成数据的多样性。

### Agentic CPT：目标不变，训练分布改变

Agentic CPT 仍然使用标准的自回归预测目标。令 \\(z_{1:T}\\) 表示长度为 \\(T\\) 的序列化 Agent 训练样本，\\(\theta\\) 表示模型参数，则：

$$
\mathcal{L}_{\mathrm{CPT}}(\theta)
=
-\frac{1}{T}\sum_{t=1}^{T}
\log p_{\theta}\!\left(z_t\mid z_{<t}\right)
$$

关键变化不在损失函数，而在训练分布：持续预训练语料中进一步加入问题分析、查询生成、工具调用、环境反馈与证据整合等 Agent 行为序列，再由 SFT 或 RL 学习完整任务策略。

### REDSearcher：结构复杂度与证据分散度

只按路径长度控制跳数并不能完整刻画搜索难度。令 \\(G=(V,E)\\) 表示推理图，\\(\operatorname{TD}(G)\\) 表示其所有合法树分解集合，REDSearcher 用树宽刻画推理约束的耦合程度：

$$
\operatorname{tw}(G)
=
\min_{(\mathcal{T},\{X_i\}_{i\in I})\in\operatorname{TD}(G)}
\left(\max_{i\in I}|X_i|-1\right),
\qquad
\mathcal{C}_{\mathrm{reasoning}}
\approx
O\!\left(Nd^{k+1}\right),
\quad k=\operatorname{tw}(G).
$$

其中 \\(X_i\\) 为树分解变量袋，\\(N\\) 为推理步数，\\(d\\) 为每步保留候选分支数（后者为解释难度变化的粗粒度代理，而非 LLM 实际运行时间的严格复杂度定理）。为避免单文档包含全部证据而被一次检索绕过，REDSearcher 进一步定义最小证据来源数：

$$
\mathcal{D}_{\mathrm{task}}
=
\min_{\mathcal{S}\subseteq\mathcal{W}}
|\mathcal{S}|
\quad
\text{s.t.}
\quad
\operatorname{Cover}(\mathcal{S},G)=\mathrm{True}.
$$

\\(\operatorname{tw}(G)\\) 与 \\(\mathcal{D}_{\mathrm{task}}\\) 联合使用比单独拉长跳数更能避免检索捷径；本项目当前路径采样以跳数为主，分支汇合拓扑与证据来源数可作为后续细粒度难度扩展方向。

### LiteResearcher：在能力边界附近采样

LiteResearcher 对每个问题生成 \\(K=8\\) 条 Rollout，只保留部分答对、部分答错的样本：

$$
c(q)=\sum_{i=1}^{K}R(o_i,q),
\qquad
\mathcal{Q}_{\mathrm{keep}}
=
\left\{
q\in\mathcal{Q}
\mid
1\leq c(q)\leq K-1
\right\}.
$$

将课程数据集中在 \\(0<c(q)<K\\) 的有效学习区间，这一思路也可迁移到 Mid-training，按模型在 Query Reformulation、Evidence Grounding 与状态转移上的成功率动态调节难度配比。

### 与本项目的联系：图上两阶段数据合成

令 \\(G=(V,E)\\) 表示实体关系图，\\(\pi=(v_0,\ldots,v_h)\\) 表示多跳路径，\\(\mathcal{W}_{\pi}=f(G,\pi)\\) 表示对应证据文档集合，两阶段数据合成可联合表示为：

$$
p(\pi,q,\tau\mid G)
=
p_{\mathrm{path}}(\pi\mid G)\,
p_{\phi}\!\left(q,\tau\mid\pi,\mathcal{W}_{\pi}\right).
$$

左侧因子决定路径结构与跳数，右侧合成模型 \\(p_{\phi}\\) 决定问题形式、查询过程与 Evidence Grounding 质量；因此质控必须同时覆盖路径证据链有效性与合成轨迹的证据忠实度。

</details>
