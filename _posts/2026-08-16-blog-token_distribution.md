---
title: "不同领域下的 Token 概率分布与熵模式观察"
date: 2026-08-16
permalink: /blog/token-distribution/
redirect_from:
  - /blog-token_distribution/
excerpt: "按数学、代码与通用语料观察模型预测的高熵与低熵 token 模式，为理解蒸馏与语言模型目标的领域差异提供直觉。"
comments: false
related: false
share: false
read_time: false
---

**动机**：统计模型生成时的 token 概率分布与熵特征，帮助理解不同领域中预测不确定性的来源。

下面按数学、代码、通用三个领域记录 Case Study 观察：

## 数学领域

- **低熵 token**：公式符号与确定性的答案 token。
- **高熵 token**：推理过程周围的自然语言描述与衔接表达。

## 代码领域

- **高熵 token**：
  - 类似特殊标签或元信息的开头片段：例如 `<repo_name>`、`<branch_name>`、`<commit_id>` 等，在看到 `"<"` 后预测 `"repo"` 时不确定性较高。
  - 代码中的注释与自由文本字符串（部分确定、部分不确定）。
- **低熵 token**：受上下文语法与命名约束较强的变量、函数与类标识符。

## 通用领域

- **高熵 token**：缺少强约束时的数字预测片段。
- **低熵模式**：常见词法与语法衔接，例如多 token 切分单词中，前缀出现后对后续子词 token 的预测高度确定。
