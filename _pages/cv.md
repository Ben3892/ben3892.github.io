---
layout: archive
title: "简历"
permalink: /cv/
author_profile: false
redirect_from:
  - /resume
  - /resume/
  - /cv-json/
  - /resume-json
  - /resume-json/
---

{% assign cv_pdf = "/files/yuan-jiangan-cv-2026.pdf" | relative_url %}

<div class="resume-page">
  <header class="resume-hero">
    <p class="resume-hero__eyebrow">CURRICULUM VITAE · UPDATED 2026</p>
    <div class="resume-hero__top">
      <div class="resume-hero__identity">
        <h2 class="resume-hero__name">
          Ben (Jiangan) Yuan <span class="resume-hero__english-name">Curriculum Vitae · Public</span>
        </h2>
        <p class="resume-hero__role">大模型算法工程师 · LLM Training / Distillation / Data</p>
      </div>
      <div class="resume-hero__actions">
        <a class="btn btn--primary" href="{{ cv_pdf }}" target="_blank" rel="noopener noreferrer">下载 PDF 简历</a>
        <a class="btn btn--inverse" href="mailto:{{ site.author.email }}">邮件联系</a>
      </div>
    </div>

    <ul class="resume-hero__meta" aria-label="基本信息">
      <li><span>当前</span><strong>百度（Baidu, Inc.）</strong></li>
      <li><span>方向</span><strong>预训练 / 中训练 / 后训练 / 知识蒸馏</strong></li>
      <li><span>所在地</span><strong>北京</strong></li>
      <li><span>邮箱</span><a href="mailto:{{ site.author.email }}">{{ site.author.email }}</a></li>
    </ul>
    <p class="resume-hero__note">网页与 PDF 均为 2026-12 公开脱敏版，不包含手机号、年龄、内部代号或未公开业务指标，代表成果仅列公开论文受控对照结果。</p>
  </header>

  <section class="resume-section" aria-labelledby="resume-work">
    <div class="resume-section__heading">
      <span class="resume-section__index">01</span>
      <h2 id="resume-work">工作经历</h2>
    </div>

    <article class="resume-entry">
      <div class="resume-entry__content">
        <div class="resume-entry__header">
          <div>
            <h3 class="resume-entry__title">百度（Baidu, Inc.）</h3>
            <p class="resume-entry__role">大模型算法工程师 · 预训练 / 中训练 / 后训练</p>
          </div>
          <time class="resume-entry__period" datetime="2025-08">2025.08 — 至今</time>
        </div>
        <p class="resume-entry__summary">
          从事大语言模型预训练、中训练与后训练算法研究，覆盖知识蒸馏目标设计、能力诊断与数据闭环、多 Teacher 思维链诊断及搜索 Agent 数据构造。
        </p>
        <ul class="resume-bullets">
          <li><strong>知识蒸馏与领域目标路由（arXiv:2607.16246）：</strong>分析持续预训练中离线 Forward KL 与 NTP 的梯度差异及超参权衡；在 24B/4.5B MoE 100B tokens 相同起点与预算受控续训中，按领域选择目标将 AIME 2024 pass@128 从纯 NTP 的 23.33% 提高到 33.33%（单次生成 pass@1 为 0.52% vs 0.57%，收益集中在多次采样）。</li>
          <li><strong>评测诊断与数据闭环（arXiv:2606.28471）：</strong>围绕四维能力切片与评测—数据映射机制开展受控验证：单变量恢复结束符（EOS）监督使 BBH 得分从 25.14 回升至 66.44（超过续训前 47.27）；按数学求解操作组合定向采样使 MATH500 pass@128 由 77.20% 升至 81.00%，AIME 2025/2026 pass@128 均由 6.67% 升至 26.67%。</li>
          <li><strong>多 Teacher SFT 与思维链诊断：</strong>围绕同题对照、约束逐项核对与思维链动作切分分析推理跳步与无依据主动给答等模式，通过数据筛选、提示词约束复查与拒绝采样指导 SFT 数据迭代，并将诊断观察与训练后受控收益分开记录。</li>
          <li><strong>搜索 Agent 数据合成与离线检索：</strong>将多跳搜索拆为证据定位、状态更新与查询改写等原子任务；已提供离线检索、重排与页面访问接口。多跳轨迹合成、原子任务课程训练及 BrowseComp 端到端评测已设计，待目标环境验证。</li>
        </ul>
      </div>
    </article>

    <article class="resume-entry">
      <div class="resume-entry__content">
        <div class="resume-entry__header">
          <div>
            <h3 class="resume-entry__title">字节跳动（ByteDance）</h3>
            <p class="resume-entry__role">企业知识问答模型训练与优化</p>
          </div>
          <time class="resume-entry__period" datetime="2024-07">2024.07 — 2025.02</time>
        </div>
        <p class="resume-entry__summary">围绕企业知识问答场景开展 SFT 训练与效果优化，并关注模型推理效率与工程可用性。</p>
      </div>
    </article>
  </section>

  <section class="resume-section" aria-labelledby="resume-education">
    <div class="resume-section__heading">
      <span class="resume-section__index">02</span>
      <h2 id="resume-education">教育经历</h2>
    </div>

    <article class="resume-entry">
      <div class="resume-entry__content">
        <div class="resume-entry__header">
          <div>
            <h3 class="resume-entry__title">香港中文大学（深圳）</h3>
            <p class="resume-entry__role">数据科学 · 硕士（全日制）</p>
          </div>
          <time class="resume-entry__period">2023.09 — 2025.07</time>
        </div>
      </div>
    </article>

    <article class="resume-entry">
      <div class="resume-entry__content">
        <div class="resume-entry__header">
          <div>
            <h3 class="resume-entry__title">华南理工大学</h3>
            <p class="resume-entry__role">工业工程 · 本科（全日制）</p>
          </div>
          <time class="resume-entry__period">2019.09 — 2023.07</time>
        </div>
      </div>
    </article>
  </section>

  <section class="resume-section" aria-labelledby="resume-impact">
    <div class="resume-section__heading">
      <span class="resume-section__index">03</span>
      <h2 id="resume-impact">代表成果</h2>
    </div>

    <div class="resume-metrics" aria-label="公开论文受控对照指标">
      <article class="resume-metric">
        <strong>23.33% → 33.33%</strong>
        <span>AIME 2024 pass@128（纯 NTP → 领域路由，arXiv:2607.16246 表 11）</span>
      </article>
      <article class="resume-metric">
        <strong>25.14 → 66.44</strong>
        <span>BBH 得分（单变量恢复 EOS 监督，arXiv:2606.28471 表 23）</span>
      </article>
      <article class="resume-metric">
        <strong>6.67% → 26.67%</strong>
        <span>AIME 2025/2026 pass@128（操作组合定向采样，arXiv:2606.28471 表 33）</span>
      </article>
    </div>

    <article class="resume-publication">
      <p class="resume-publication__label">PREPRINT · 2026 · 共同第一作者（排第 1）</p>
      <h3>Let the Data Decide: Supervision Analysis, Capability Trade-offs, and Adaptive Objective Routing in Continued Pre-Training via Off-Policy Distillation</h3>
      <p>Jiangan Yuan*, Zhixuan Li*, Han Xu（Equal contribution）。在 24B/4.5B MoE 100B tokens 受控续训中，领域路由使 AIME 2024 pass@128 达到 33.33%（纯 NTP 23.33%、纯蒸馏 10.00%），pass@1 为 0.52%（纯 NTP 0.57%）；AIME 2025 pass@128 为 23.33%（与纯 NTP 持平）。</p>
      <a href="https://arxiv.org/abs/2607.16246" target="_blank" rel="noopener noreferrer">查看 arXiv <span aria-hidden="true">↗</span></a>
      · <a href="{{ "/publication/let-the-data-decide/" | relative_url }}">论文摘要</a>
    </article>

    <article class="resume-publication">
      <p class="resume-publication__label">PREPRINT · 2026 · 共同第一作者（排第 2）</p>
      <h3>Data and Evaluation Closed-Loop for Model Capability Enhancement</h3>
      <p>Zhixuan Li*, Jiangan Yuan*, Han Xu（Equal contribution）。以四维能力切片连接评测诊断与数据干预：单变量修复 EOS 监督使 BBH 从 25.14 回升至 66.44（超续训前 47.27）；数学操作组合定向采样使 MATH500 pass@128 由 77.20% 升至 81.00%，AIME 2025/2026 pass@128 由 6.67% 升至 26.67%。</p>
      <a href="https://arxiv.org/abs/2606.28471" target="_blank" rel="noopener noreferrer">查看 arXiv <span aria-hidden="true">↗</span></a>
      · <a href="{{ "/publication/data-and-evaluation-closed-loop/" | relative_url }}">论文摘要</a>
    </article>

    <div class="resume-links">
      <a href="{{ "/portfolio/llm-distillation-objectives/" | relative_url }}">蒸馏目标设计</a>
      <a href="{{ "/portfolio/teacher-cot-transfer/" | relative_url }}">多 Teacher 思维链诊断</a>
      <a href="{{ "/portfolio/math-code-data-pipeline/" | relative_url }}">数学与代码数据闭环</a>
      <a href="{{ "/portfolio/evaluation-diagnosis-loop/" | relative_url }}">能力诊断与评测闭环</a>
      <a href="{{ "/portfolio/search-agent-data-synthesis/" | relative_url }}">搜索 Agent 数据合成</a>
    </div>
  </section>

  <section class="resume-section" aria-labelledby="resume-skills">
    <div class="resume-section__heading">
      <span class="resume-section__index">04</span>
      <h2 id="resume-skills">专业能力</h2>
    </div>

    <div class="resume-skills">
      <article class="resume-skill-group">
        <h3>模型训练</h3>
        <div class="resume-chip-list">
          <span class="resume-chip">LLM Pre-training</span>
          <span class="resume-chip">Mid-training</span>
          <span class="resume-chip">Post-training</span>
          <span class="resume-chip">SFT</span>
          <span class="resume-chip">Knowledge Distillation</span>
          <span class="resume-chip">Forward KL</span>
          <span class="resume-chip">NTP</span>
        </div>
      </article>
      <article class="resume-skill-group">
        <h3>数据与评测</h3>
        <div class="resume-chip-list">
          <span class="resume-chip">Data Synthesis</span>
          <span class="resume-chip">Quality Filtering</span>
          <span class="resume-chip">Benchmark Attribution</span>
          <span class="resume-chip">Curriculum Learning</span>
        </div>
      </article>
      <article class="resume-skill-group">
        <h3>检索与 Agent</h3>
        <div class="resume-chip-list">
          <span class="resume-chip">BM25</span>
          <span class="resume-chip">Embedding / Reranking</span>
          <span class="resume-chip">Entity Graph</span>
          <span class="resume-chip">Multi-hop Reasoning</span>
        </div>
      </article>
      <article class="resume-skill-group">
        <h3>训练系统</h3>
        <div class="resume-chip-list">
          <span class="resume-chip">Distributed Training</span>
          <span class="resume-chip">CUDA</span>
          <span class="resume-chip">Triton</span>
          <span class="resume-chip">Kernel Fusion</span>
        </div>
      </article>
    </div>
  </section>

  <footer class="resume-hero resume-hero--compact">
    <div class="resume-hero__top">
      <div>
        <p class="resume-hero__eyebrow">CONTACT</p>
        <h2>欢迎交流大模型训练、蒸馏与数据研究。</h2>
      </div>
      <div class="resume-hero__actions">
        <a class="btn btn--primary" href="mailto:{{ site.author.email }}">{{ site.author.email }}</a>
        <a class="btn btn--inverse" href="https://github.com/{{ site.author.github }}" target="_blank" rel="noopener noreferrer">GitHub</a>
        {% if site.author.googlescholar %}
          <a class="btn btn--inverse" href="{{ site.author.googlescholar }}" target="_blank" rel="noopener noreferrer">Google Scholar</a>
        {% endif %}
      </div>
    </div>
  </footer>
</div>
