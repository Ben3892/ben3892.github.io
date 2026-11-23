---
permalink: /
title: "Ben (Jiangan) Yuan"
author_profile: true
---

<section class="home-intro" aria-labelledby="home-intro-title">
  <p class="home-intro__eyebrow">LLM SYSTEMS · DISTILLATION · HIGH-PERFORMANCE COMPUTING</p>
  <h2 id="home-intro-title" class="home-intro__title">让大模型训练更高效、更可靠。</h2>
  <p class="home-intro__lead">
    我目前在百度搜索策略部从事大语言模型预训练与中训练，关注知识蒸馏、训练数据与评测闭环、搜索 Agent 中训练及大模型可解释性。
  </p>
  <div class="home-intro__actions">
    <a class="btn btn--primary" href="{{ site.baseurl }}/publications/">查看论文</a>
    <a class="btn btn--inverse" href="{{ site.baseurl }}/blog/">阅读博客</a>
  </div>
</section>

<section class="home-section" aria-labelledby="about-heading">
  <div class="section-heading">
    <p class="section-heading__index">01</p>
    <h2 id="about-heading">关于我</h2>
  </div>
  <p>
    2025 年 8 月至今，我在百度参与 100B 级 MoE 搜索大模型的预训练与中训练，主要负责蒸馏目标、数学与代码数据策略、评测归因和搜索 Agent 数据合成。
  </p>
  <p>
    我在香港中文大学（深圳）获得数据科学硕士学位，本科毕业于华南理工大学。此前曾在字节跳动飞书搜索团队从事企业知识问答模型的 SFT 训练与优化。
  </p>
</section>

<section class="home-section" aria-labelledby="research-heading">
  <div class="section-heading">
    <p class="section-heading__index">02</p>
    <h2 id="research-heading">研究方向</h2>
  </div>
  <div class="interest-grid">
    <article class="interest-card">
      <p class="interest-card__number">01</p>
      <h3>LLM Training</h3>
      <p>大语言模型预训练、后训练和稳定高效的训练方法。</p>
    </article>
    <article class="interest-card">
      <p class="interest-card__number">02</p>
      <h3>Knowledge Distillation</h3>
      <p>面向大模型的知识迁移、分布对齐和高效蒸馏目标。</p>
    </article>
    <article class="interest-card">
      <p class="interest-card__number">03</p>
      <h3>Distributed Systems</h3>
      <p>分布式训练、并行策略，以及大规模训练系统性能优化。</p>
    </article>
  </div>
</section>

<section class="home-section" aria-labelledby="work-heading">
  <div class="section-heading">
    <p class="section-heading__index">03</p>
    <h2 id="work-heading">代表成果</h2>
  </div>
  <div class="work-grid">
    <article class="work-card">
      <p class="work-card__type">LLM TRAINING</p>
      <h3>大模型蒸馏目标设计</h3>
      <p>分析 Forward KL 与 NTP 的领域权衡，并将领域条件监督策略从代理实验扩展到目标模型。</p>
      <p class="work-card__links"><a href="{{ '/portfolio/llm-distillation-objectives/' | relative_url }}">项目详情 →</a></p>
    </article>
    <article class="work-card">
      <p class="work-card__type">PREPRINT · 2026</p>
      <h3>Let the Data Decide</h3>
      <p>主导研究思路、实验设计、实现与评估，系统研究持续预训练中的监督信号选择、能力权衡与自适应目标路由。</p>
      <p class="work-card__links"><a href="https://arxiv.org/abs/2607.16246" target="_blank" rel="noopener noreferrer">arXiv ↗</a></p>
    </article>
    <article class="work-card">
      <p class="work-card__type">DATA & EVALUATION</p>
      <h3>数学与代码数据质量闭环</h3>
      <p>连接合成、过滤、沙箱校验与错误归因，通过等 Token 对照实验验证数据干预的收益。</p>
      <p class="work-card__links"><a href="{{ '/portfolio/math-code-data-pipeline/' | relative_url }}">项目详情 →</a></p>
    </article>
    <article class="work-card">
      <p class="work-card__type">OPEN SOURCE · EVALUATION</p>
      <h3>能力诊断与题级评测闭环</h3>
      <p>连接能力切片、过程标注与重复作答统计，已接入 AIME 整数答案判分和 pass@k。</p>
      <p class="work-card__links"><a href="{{ '/portfolio/evaluation-diagnosis-loop/' | relative_url }}">项目详情</a> · <a href="https://github.com/Ben3892/data_evaluation_loop">GitHub</a></p>
    </article>
    <article class="work-card">
      <p class="work-card__type">OPEN SOURCE · TRAINING</p>
      <h3>最小训练与递归 SFT 实验框架</h3>
      <p>统一预训练、SFT 与 checkpoint 流转；已提供 A800 验收脚本，真实 GPU 验证待完成。</p>
      <p class="work-card__links"><a href="{{ '/portfolio/training-experiment-framework/' | relative_url }}">项目详情</a> · <a href="https://github.com/Ben3892/nano_model_experiment_framework">GitHub</a></p>
    </article>
    <article class="work-card">
      <p class="work-card__type">OPEN SOURCE · SEARCH AGENT</p>
      <h3>搜索 Agent 离线检索环境</h3>
      <p>组合 BM25、Embedding/FAISS 与重排，提供文档搜索、chunk 检索与访问接口。</p>
      <p class="work-card__links"><a href="{{ '/portfolio/search-agent-data-synthesis/' | relative_url }}">项目详情</a> · <a href="https://github.com/Ben3892/search_agent_environment">GitHub</a></p>
    </article>
  </div>
</section>

<section class="home-section home-columns" aria-label="动态与博客">
  <div>
    <div class="section-heading">
      <p class="section-heading__index">04</p>
      <h2>最新动态</h2>
    </div>
    <ul class="timeline-list">
      <li><time datetime="2026-11-23">2026-11-23</time><span>训练实验框架合并 <a href="https://github.com/Ben3892/nano_model_experiment_framework/pull/2">A800 smoke 脚本与原生 Megatron RSI 接入</a>，真实 GPU 验收待完成。</span></li>
      <li><time datetime="2026-11-20">2026-11-20</time><span>评测闭环合并 <a href="https://github.com/Ben3892/data_evaluation_loop/pull/2">AIME 整数答案判分与 pass@k</a>，支持导入结果的离线评测。</span></li>
      <li><time>2026-07</time><span>预印本 <em>Let the Data Decide</em> 发布于 arXiv。</span></li>
      <li><time>2025-08</time><span>加入百度搜索策略部，从事大模型预训练与中训练。</span></li>
      <li><time>2025-07</time><span>获香港中文大学（深圳）数据科学硕士学位。</span></li>
      <li><time>2023-07</time><span>获华南理工大学学士学位。</span></li>
    </ul>
  </div>

  <div>
    <div class="section-heading">
      <p class="section-heading__index">05</p>
      <h2>近期文章</h2>
    </div>
    {% assign visible_posts = site.posts | where_exp: "post", "post.published != false" %}
    {% if visible_posts.size > 0 %}
      <ul class="recent-posts">
        {% for post in visible_posts limit:3 %}
          <li>
            <time datetime="{{ post.date | date_to_xmlschema }}">{{ post.date | date: "%Y-%m-%d" }}</time>
            <a href="{{ site.baseurl }}{{ post.url }}">{{ post.title }}</a>
          </li>
        {% endfor %}
      </ul>
    {% else %}
      <div class="empty-state">第一篇技术文章正在整理中。</div>
      <!-- 维护提示：从 _drafts/post-draft.md 复制模板后发布到 _posts/。 -->
    {% endif %}
  </div>
</section>

<section class="home-section contact-panel" aria-labelledby="contact-heading">
  <div>
    <p class="section-heading__index">06</p>
    <h2 id="contact-heading">联系与合作</h2>
    <p>欢迎围绕大模型训练、知识蒸馏、预训练数据、大模型可解释性进行交流。</p>
    <p>学术讨论、工程实践或潜在合作，都可以通过邮件与我联系。</p>
  </div>
  <div class="contact-panel__actions">
    <a class="btn btn--primary" href="mailto:{{ site.author.email }}">发送邮件</a>
    <a class="btn btn--inverse" href="https://github.com/{{ site.author.github }}">GitHub</a>
  </div>
</section>

