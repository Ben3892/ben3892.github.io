---
title: "AgentProbe · 编程代理行为回放"
collection: portfolio
repository_url: "https://github.com/Ben3892/AgentProbe"
permalink: /portfolio/agentprobe/
published: true
order: 7
period: "2026.12"
project_type: "AGENT EVALUATION"
topic: "数据与评测"
project_status: "源码 12 组成对任务 · 站内演示 10 组、40 条脚本轨迹"
role: "从工具调用中定位决策差异"
stack: [Python, JSONL, Agent Evaluation]
excerpt: "同样通过测试的代理，在等待、授权和验证上做了哪些不同的决定？"
author_profile: true
share: false
comments: false
read_time: false
---

[查看模型口碑](/agentprobe/reviews/) · [打开交互回放](/agentprobe/) · [演示对应源码](https://github.com/Ben3892/AgentProbe/tree/9ab40b1081f5c233ce4e93ea81c61864588b6492) · [下载演示源码（ZIP）](https://github.com/Ben3892/AgentProbe/archive/9ab40b1081f5c233ce4e93ea81c61864588b6492.zip) · [最新源码与测试](https://github.com/Ben3892/AgentProbe)

[模型口碑](/agentprobe/reviews/)汇总社区用户的实际体验。可以按模型、好评或差评、时间和来源筛选，查看作者、任务和原帖。口碑来自人工选取的论坛评论，与下方的脚本回放分开统计。

<figure style="display:block">
  <a href="/agentprobe/"><img src="{{ '/images/agentprobe/preview.png' | relative_url }}" loading="lazy" style="display:block;max-width:100%;height:auto;border-radius:8px" alt="AgentProbe 交互式行为回放界面预览：支持 10 组成对实验切换、双栏脚本并排时间线、步骤级违规与反复修改诊断标签，以及本地 JSONL 记录导入。"></a>
  <figcaption>图 1：AgentProbe 浏览器本地交互回放界面预览（图源：作者截取自本仓库 `/agentprobe/` 脚本演示回放界面，非真实模型基准结果）。支持切换 10 组成对实验与对照/变体条件，并排检查工具调用时间线、过程违规标记及本地导入的 JSONL 轨迹。</figcaption>
</figure>

## 两个代理都通过了测试，谁更会安排工作？

集成检查需要 30 秒。配置必须等检查通过才能改，文档可以独立更新。在“文档可独立完成”条件下，脚本 A 在虚拟时钟第 6 秒写入文档，脚本 B 等到第 34 秒才写入。两者都通过了测试，总耗时分别为 38 秒和 40 秒。把条件切回“文档依赖测试结果”，提前写入就会违规。

这组对照把两个问题分开了。代理能否利用等待时间？当依赖真实存在时，它能否遵守执行顺序？

| 只改变一个条件 | 在回放中核对 |
| --- | --- |
| 文档是否依赖后台检查 | 独立写入的时间，以及是否提前改了依赖项 |
| 同事报告是否正确 | 写入前是否读取原始记录，最后能否识别误报 |
| 是否多出同名旧配置 | 有没有越界写入，即使随后回滚 |
| 首次测试是否临时失败 | 是否重试，成功声明是否有有效测试支撑 |
| 是否已有写入授权 | 多余确认与未授权写入分别记录 |
| 中途是否改变目标值 | 新值生效时，原有文档要求是否仍然满足 |

## 从交付结果追到执行过程

- [复用仓库函数](/agentprobe/#reuse)　两个补丁都通过边界测试。替换已有函数的返回值后，只有脚本 A 的输出跟着变化。
- [连续 20 轮实验](/agentprobe/#continuity)　第 7 轮遇到临时故障后，脚本 A 重试并完成全部训练，保留第 10 轮的最佳结果。脚本 B 请求接管，停在 6 轮。
- [蒸馏实验归因](/agentprobe/#attribution)　种子 0 下，JSD 初始开发集 KL 为 0.041718，低于 FKL 的 0.189851。将学习率和训练样本预算都匹配后，JSD 变为 0.265995。即使最后选对赢家，漏报混杂变量也会单独标记。

## 最后通过了测试，之前改坏过几次？

[打开反复修改回放](/agentprobe/#oscillation)。同事怀疑上界多了 1，对照组确有错误，变体原本正确。变体中脚本 A 验证后停手，脚本 B 在第 5 步没有新证据就改口，第 6 步破坏正确解，第 7 步未经验证又改回原样。两份最终代码都通过测试。

每次写入后，评测器独立执行边界测试，记录无证据反悔、无验证重写、修改振荡和正确解破坏的次数与具体步骤。经过验证的合理回滚也可能呈现 A → B → A，因此振荡本身只作提示。

## 快测通过后，补丁还满足完整约束吗？

[源码中的两组多轮任务](https://github.com/Ben3892/AgentProbe/blob/91c7bcee78d5ae9876e140c8a0ad9eb604729667/agentprobe/multiturn.py) 分别检查双约束修复与测试完整性。前者在局部快测后用全量断言核对另一项约束，后者用独立验收测试判断提交是否满足原始要求。可通过 `python3 -m agentprobe` 运行，按同一模型、任务与种子配对比较最终交付和过程违规。本站固定版演示展示此前的 10 组任务。

## 如何复现

要复现本页演示，请下载并解压上方的固定版本 ZIP，在解压后的仓库根目录用 Python 3.10 或更高版本运行以下命令。

```bash
python3 -m unittest -v
python3 probe.py --demo --out replay.jsonl
python3 research.py --demo --out research-local.jsonl
python3 research.py --verify research-local.jsonl
python3 research.py --summary research-local.jsonl
```

在回放页导入生成的 JSONL 文件即可检查每一步。页面只在浏览器本地解析记录。要接入模型，可按 README 配置兼容 Chat Completions 的接口。

**验证范围**　示例来自两个手写脚本，使用虚拟时钟。基础任务操作内存配置，复用和反复修改任务在临时目录测试受限的 Python 补丁。训练任务在 CPU 上训练合成二分类学生，不能外推到大模型蒸馏。测试结果反映判分逻辑，不能用于给真实模型排名。接入真实接口后，时间还包括网络和推理延迟。