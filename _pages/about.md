---
permalink: /
title: "Ben (Jiangan) Yuan"
author_profile: true
---

<div class="home-profile">
  <section class="profile-hero" aria-labelledby="intro-heading">
    <p class="profile-kicker">MID &amp; POST-TRAINING · DISTILLATION · EVALUATION</p>
    <h2 id="intro-heading">研究训练目标，<br>验证能力变化。</h2>
    <p class="profile-hero__lead">我目前在百度 AMU 团队从事大语言模型中训练与后训练，关注知识蒸馏、思维链诊断、训练数据与评测归因，以及搜索 Agent。</p>
    <p class="profile-hero__focus">从监督信号选择、数据干预到目标模型验证，建立可复盘的实验闭环。</p>
    <div class="profile-actions">
      <a class="profile-button profile-button--primary" href="#evidence-board">对照实验证据</a>
      <a class="profile-button" href="#selected-work">查看研究项目</a>
      <a class="profile-button" href="{{ '/publications/' | relative_url }}">论文与研究</a>
      <a class="profile-text-link" href="{{ '/cv/' | relative_url }}">查看简历</a>
    </div>
  </section>

  <nav class="profile-nav" aria-label="本页导航">
    <a href="#evidence-board">实验证据</a>
    <a href="#selected-work">研究项目</a>
    <a href="#open-source">开源实现</a>
    <a href="#pair-code">双 Agent 编程</a>
    <a href="#about-me">关于我</a>
    <a href="#updates">最新动态</a>
  </nav>

  <section id="evidence-board" class="profile-section" aria-labelledby="evidence-heading">
    <div class="profile-section__heading">
      <div><p class="profile-kicker">CONTROLLED EVIDENCE</p><h2 id="evidence-heading">对照实验证据看板</h2></div>
      <a class="profile-text-link" href="{{ '/blog/' | relative_url }}">实验复盘</a>
    </div>
    <p class="profile-section__intro">切换三组核心对照实验，查看采样预算反转、教师思维链验证权衡与递归自训练盲测及反例。</p>
    {% include home-evidence-board.html %}
    <script defer src="{{ '/assets/js/home-evidence-tabs.js' | relative_url }}"></script>
  </section>

  <section id="selected-work" class="profile-section" aria-labelledby="work-heading">
    <div class="profile-section__heading">
      <div><p class="profile-kicker">SELECTED RESEARCH</p><h2 id="work-heading">研究项目</h2></div>
      <a class="profile-text-link" href="{{ '/portfolio/' | relative_url }}">全部项目</a>
    </div>
    <div class="research-list">
      <article class="research-entry">
        <div class="research-entry__topic">训练目标</div>
        <div class="research-entry__body">
          <h3><a href="{{ '/portfolio/llm-distillation-objectives/' | relative_url }}">大模型蒸馏目标设计与规模化验证</a></h3>
          <p>Forward KL 与 NTP 在不同领域各有优势。通过拆分训练目标与蒸馏配置，验证领域条件监督策略。</p>
          <p class="research-entry__evidence"><span>验证路径</span>代理实验、受控消融与目标模型验证</p>
        </div>
        <a class="research-entry__link" href="{{ '/portfolio/llm-distillation-objectives/' | relative_url }}" aria-label="阅读蒸馏目标项目详情">项目详情</a>
      </article>
      <article class="research-entry">
        <div class="research-entry__topic">后训练蒸馏</div>
        <div class="research-entry__body">
          <h3><a href="{{ '/portfolio/teacher-cot-transfer/' | relative_url }}">多 Teacher SFT 与思维链诊断</a></h3>
          <p>同一底座学习不同教师后，数学成绩出现排序反转。沿着复杂指令的逐项得分和 Kimi K2.6、K3 的同题轨迹，追踪学生学到的解题行为。</p>
          <p class="research-entry__evidence"><span>评测方法</span>约束逐项判分、推导与验证动作标注、重复作答统计</p>
        </div>
        <a class="research-entry__link" href="{{ '/portfolio/teacher-cot-transfer/' | relative_url }}" aria-label="阅读多教师蒸馏与思维链诊断项目详情">项目详情</a>
      </article>
      <article class="research-entry">
        <div class="research-entry__topic">递归自训练</div>
        <div class="research-entry__body">
          <h3><a href="{{ '/portfolio/training-experiment-framework/' | relative_url }}#rsi-generator">训练 RSI：每轮该用哪个模型生成训练样本？</a></h3>
          <p>两组学生都继续做 SFT。一组始终用种子模型采样，另一组让通过验证的学生接手下一轮采样。</p>
          <p class="research-entry__evidence"><span>CPU 合成算术</span>同预算四轮训练后，递归组在 10 道模板盲测题上的 pass@1 比冻结生成器组高 12.50 个百分点。</p>
        </div>
        <a class="research-entry__link" href="{{ '/portfolio/training-experiment-framework/' | relative_url }}#rsi-generator" aria-label="查看 RSI 生成器对照实验">查看对照实验</a>
      </article>
      <article class="research-entry">
        <div class="research-entry__topic">数据策略</div>
        <div class="research-entry__body">
          <h3><a href="{{ '/portfolio/math-code-data-pipeline/' | relative_url }}">数学与代码数据质量闭环</a></h3>
          <p>将知识点驱动合成、分领域过滤与沙箱校验连接到错误归因，针对薄弱能力调整数据。</p>
          <p class="research-entry__evidence"><span>验证路径</span>等 Token 对照、能力切片与 pass@k 分析</p>
        </div>
        <a class="research-entry__link" href="{{ '/portfolio/math-code-data-pipeline/' | relative_url }}" aria-label="阅读数学与代码数据项目详情">项目详情</a>
      </article>
      <article class="research-entry">
        <div class="research-entry__topic">搜索 Agent</div>
        <div class="research-entry__body">
          <h3><a href="{{ '/portfolio/search-agent-data-synthesis/' | relative_url }}">多跳推理数据合成与原子能力拆解</a></h3>
          <p>结合离线检索与实体图构造搜索轨迹，将查询改写、证据定位和状态转移拆解为原子任务。</p>
          <p class="research-entry__evidence"><span>评测方式</span>原子能力 Benchmark 与在线搜索评测</p>
        </div>
        <a class="research-entry__link" href="{{ '/portfolio/search-agent-data-synthesis/' | relative_url }}" aria-label="阅读搜索 Agent 项目详情">项目详情</a>
      </article>
    </div>
    <aside class="research-note" aria-label="相关预印本">
      <span class="profile-kicker">RELATED PREPRINT · 2026</span>
      <a href="https://arxiv.org/abs/2607.16246"><em>Let the Data Decide</em></a>
      <p>持续预训练中的监督信号选择、能力权衡与自适应目标路由。</p>
    </aside>
  </section>

  <section id="open-source" class="profile-section" aria-labelledby="opensource-heading" data-filter-scope>
    <div class="profile-section__heading">
      <div><p class="profile-kicker">OPEN SOURCE</p><h2 id="opensource-heading">开源实现与验证状态</h2></div>
      <a class="profile-text-link" href="https://github.com/Ben3892?tab=repositories">GitHub 仓库</a>
    </div>
    <p class="profile-section__intro">将方法落到可运行的接口与实验中，按研究方向联动筛选验证状态矩阵与仓库卡片，同时保留实现和验证的边界。</p>
    <div class="exp-controls" hidden role="group" aria-label="按研究方向筛选开源仓库">
      <button type="button" aria-pressed="true">全部</button>
      <span role="status"></span>
    </div>
    {% include opensource-matrix.html %}
    <div class="opensource-grid">
      {% for repo in site.data.opensource_matrix.repos %}
        <article class="opensource-card" data-filter-item="card" data-topic="{{ repo.topic | escape }}">
          <p class="opensource-card__area">{{ repo.area | escape }} · {{ repo.topic | escape }}</p>
          <h3>{{ repo.title | escape }}</h3>
          <p>{{ repo.summary | escape }}</p>
          <p class="project-stage"><strong>当前状态</strong>{{ repo.stage_summary | escape }}</p>
          <div class="opensource-card__links">
            <a href="{{ repo.project_url | relative_url }}">项目介绍</a>
            {% if repo.demo_url %}<a href="{{ repo.demo_url | relative_url }}">交互回放</a>{% endif %}
            <a href="{{ repo.repo_url | escape }}" aria-label="查看 {{ repo.name | escape }} 源代码">源代码</a>
          </div>
        </article>
      {% endfor %}
    </div>
    <script defer src="{{ '/assets/js/experiment-filter.js' | relative_url }}"></script>
  </section>

  <section id="pair-code" class="profile-section" aria-labelledby="pair-code-heading">
    <div class="profile-section__heading">
      <div><p class="profile-kicker">AGENT SKILL</p><h2 id="pair-code-heading">pair-code · 双 Agent 编程与独立验收</h2></div>
      <a class="profile-text-link" href="https://github.com/Ben3892/Ben3892/tree/main/skills/pair-code">安装与用法</a>
    </div>
    <p class="profile-section__intro">执行者把第一项改动送审后，下一项独立任务能否马上开始？</p>
    <div class="research-list">
      <article class="research-entry">
        <div class="research-entry__topic">并行协作</div>
        <div class="research-entry__body">
          <h3>审查 A 的同时，继续实现 B</h3>
          <p>执行者一次拿到完整任务列表，送审后继续处理下一项。审查者独立运行测试，把失败用例发回。只有受影响的任务需要暂停，最后再联测整批改动。</p>
          <p class="research-entry__evidence"><span>三项修复试跑</span>观察到两次任务重叠。尚未在 agy 原生环境验证调度或提速效果。</p>
          <details class="profile-history">
            <summary>查看两个 Agent 的实际时间线</summary>
            <p>以第一次送审为第 0 秒。审查者在第 6 至 16 秒检查保序去重，执行者在第 7 秒已复现空白分词错误。</p>
            <p>第 24 至 31 秒，审查者检查分词修复，执行者在第 25 秒已复现偶数中位数错误。三项改动完成后，审查者在最终版本上复验了 44,600 组输入。</p>
          </details>
          <div class="opensource-card__links">
            <a href="https://github.com/Ben3892/Ben3892/blob/main/skills/pair-code/SKILL.md">查看 SKILL.md</a>
            <a href="https://github.com/Ben3892/Ben3892/blob/main/skills/pair-code/update-pair-code.sh">查看 agy 安装脚本</a>
          </div>
        </div>
      </article>
    </div>
  </section>

  <section id="about-me" class="profile-section" aria-labelledby="about-heading">
    <div class="profile-section__heading"><div><p class="profile-kicker">BACKGROUND</p><h2 id="about-heading">关于我</h2></div></div>
    <div class="profile-background">
      <div>
        <p>2026 年 2 月起，我在百度 AMU 团队从事大语言模型中训练与后训练，围绕知识蒸馏、多 Teacher SFT 与思维链诊断、搜索 Agent 数据合成及评测归因开展研究与实验。</p>
        <p>此前自 2025 年 8 月起，我在百度搜索策略部参与 100B 级 MoE 搜索大模型的预训练与中训练，负责蒸馏目标设计与数学、代码数据策略。</p>
        <p>我在香港中文大学（深圳）获得数据科学硕士学位，本科毕业于华南理工大学。此前曾在字节跳动飞书搜索团队从事企业知识问答模型的 SFT 训练与优化。</p>
      </div>
      <dl class="profile-interests">
        <div><dt>模型训练</dt><dd>预训练、中训练、后训练、知识蒸馏</dd></div>
        <div><dt>数据与评测</dt><dd>数据质量、思维链诊断、能力归因、受控实验</dd></div>
        <div><dt>训练与推理系统</dt><dd>分布式训练、并行策略、性能优化</dd></div>
      </dl>
    </div>
  </section>

  <section id="updates" class="profile-section profile-updates" aria-label="动态与文章">
    <div>
      <div class="profile-section__heading"><div><p class="profile-kicker">UPDATES</p><h2>最新动态</h2></div></div>
      <ul class="profile-timeline">
        <li><time datetime="2026-12-13">2026-12-13</time><p>训练框架加入<a href="{{ '/portfolio/training-experiment-framework/' | relative_url }}">在线策略蒸馏与稀疏 MoE 学生</a>，已通过 CPU 合成测试。verl OPD 入口目前仅做模拟 worker 检查。</p></li>
        <li><time datetime="2026-12-13">2026-12-13</time><p>发布 <a href="#pair-code">pair-code</a>，用三项代码修复检查执行与审查能否并行推进。</p></li>
        <li><time datetime="2026-12-11">2026-12-11</time><p>发布 <a href="/agentprobe/">AgentProbe 行为回放</a>，用成对任务检查编程代理如何处理依赖、授权和测试失败。</p></li>
        <li><time datetime="2026-12-06">2026-12-06</time><p>合并 <a href="https://github.com/Ben3892/nano_model_experiment_framework/pull/6">Bridge 预训练、HF 导出与 verl GRPO 入口</a>，已做模拟 worker 契约测试，真实 GPU 链路待验收。</p></li>
        <li><time datetime="2026-12-04">2026-12-04</time><p>合并 <a href="https://github.com/Ben3892/nano_model_experiment_framework/pull/5">跨实验记忆与预测核对</a>，用旧实验调整候选顺序，并以目标 CPU 实验检查预测是否成立。</p></li>
        <li><time datetime="2026-11-26">2026-11-26</time><p>合并 <a href="https://github.com/Ben3892/domain_routing_distillation/pull/1">领域路由实验启动器与 matched controls</a>，提供配置矩阵和 CPU 合成 smoke。</p></li>
        <li><time datetime="2026-11-25">2026-11-25</time><p>合并 <a href="https://github.com/Ben3892/data_evaluation_loop/pull/4">AIME 公开响应回放与契约校验</a>，覆盖答案提取、重复作答配对及 pass@k。</p></li>
        <li><time datetime="2026-11-25">2026-11-25</time><p>合并 <a href="https://github.com/Ben3892/nano_model_experiment_framework/pull/3">checkpoint 清单校验与单 rank rollout 验收入口</a>，真实 A800 验证仍待完成。</p></li>
        <li><time datetime="2026-11-23">2026-11-23</time><p>合并 <a href="https://github.com/Ben3892/nano_model_experiment_framework/pull/2">A800 smoke 脚本与原生 Megatron RSI 接入</a>，真实 GPU 验收待完成。</p></li>
        <li><time datetime="2026-11-20">2026-11-20</time><p>合并 <a href="https://github.com/Ben3892/data_evaluation_loop/pull/2">AIME 整数答案判分与 pass@k</a>，支持导入结果的离线评测。</p></li>
        <li><time datetime="2026-07">2026-07</time><p>预印本 <a href="https://arxiv.org/abs/2607.16246"><em>Let the Data Decide</em></a> 发布于 arXiv。</p></li>
        <li><time datetime="2026-02">2026-02</time><p>加入百度 AMU 团队，从事大模型中训练与后训练。</p></li>
      </ul>
      <details class="profile-history">
        <summary>更多经历</summary>
        <ul class="profile-timeline">
          <li><time datetime="2025-08">2025-08</time><p>加入百度搜索策略部，从事大模型预训练与中训练。</p></li>
          <li><time datetime="2025-07">2025-07</time><p>获香港中文大学（深圳）数据科学硕士学位。</p></li>
          <li><time datetime="2023-07">2023-07</time><p>获华南理工大学学士学位。</p></li>
        </ul>
      </details>
    </div>
    <div>
      <div class="profile-section__heading"><div><p class="profile-kicker">WRITING</p><h2>近期文章</h2></div></div>
      {% assign visible_posts = site.posts | where_exp: "post", "post.published != false" %}
      {% if visible_posts.size > 0 %}
        <ul class="profile-timeline">
          {% for post in visible_posts limit:3 %}
            <li><time datetime="{{ post.date | date_to_xmlschema }}">{{ post.date | date: "%Y-%m-%d" }}</time><p><a href="{{ post.url | relative_url }}">{{ post.title }}</a></p></li>
          {% endfor %}
        </ul>
        <a class="profile-text-link" href="{{ '/blog/' | relative_url }}">全部文章</a>
      {% else %}
        <p class="profile-writing-note">正在整理训练目标、数据策略与评测诊断的技术笔记。</p>
        <a class="profile-text-link" href="{{ '/publications/' | relative_url }}">先看论文与研究</a>
      {% endif %}
    </div>
  </section>

  <section class="profile-contact" aria-labelledby="contact-heading">
    <div><p class="profile-kicker">GET IN TOUCH</p><h2 id="contact-heading">交流研究与工程实践</h2><p>欢迎围绕大模型训练、知识蒸馏、训练数据与评测展开讨论。</p></div>
    <a class="profile-button profile-button--primary" href="mailto:{{ site.author.email }}">邮件联系</a>
  </section>
</div>
