---
title: "AgentProbe · 编程代理行为回放"
collection: portfolio
repository_url: "https://github.com/Ben3892/AgentProbe"
permalink: /portfolio/agentprobe/
published: true
order: 7
period: "2026.12"
project_type: "AGENT EVALUATION"
project_status: "6 组成对实验 · 24 条脚本演示轨迹"
role: "从工具调用中定位决策差异"
stack: [Python, JSONL, Agent Evaluation]
excerpt: "同样通过测试的代理，在等待、授权和验证上做了哪些不同的决定？"
author_profile: true
share: false
comments: false
read_time: false
---

[打开交互回放](/agentprobe/) · [查看 GitHub 源码与测试](https://github.com/Ben3892/AgentProbe) · [下载演示对应源码（ZIP）](https://github.com/Ben3892/AgentProbe/archive/195d15bdff135da0b13daf7d347b78d37215c530.zip)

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

## 如何复现

在仓库根目录下用 Python 3.10 或更高版本运行以下命令。

```bash
python3 -m unittest -v
python3 probe.py --demo --out replay.jsonl
```

在回放页导入生成的 JSONL 文件即可检查每一步。页面只在浏览器本地解析记录。要接入模型，可按 README 配置兼容 Chat Completions 的接口。

**验证范围**　示例来自两个手写脚本，使用模拟仓库和虚拟时钟。测试结果反映判分逻辑，不能用于给真实模型排名。接入真实接口后，时间还包括网络和推理延迟。