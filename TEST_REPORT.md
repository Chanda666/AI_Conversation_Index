# v1.0.0 测试说明

测试使用 Chromium + Playwright，在本地模拟 DOM 中直接注入与发行包相同的 `index-core.js` 和 `content.js`（只将平台判断在测试中固定为对应平台）。浏览器环境禁止访问真实站点和模拟域名，因此不能在实际站点验证扩展加载、登录状态和用户账号的实时网页结构。测试没有调用网站或账号 API。

| 模拟场景 | 初始可加载轮数 | 补载次数 | 期望消息数 | 实际提问/回复 | 结果 |
|---|---:|---:|---:|---:|---|
| 新版 ChatGPT，分页 + 虚拟挂载，正向滚动 | 7 | 4 | 46 | 23/23 | 通过 |
| 新版 ChatGPT，分页 + 虚拟挂载，反向滚动 | 7 | 4 | 46 | 23/23 | 通过 |
| 旧版 ChatGPT role/turn 结构，分页 + 虚拟挂载 | 7 | 4 | 46 | 23/23 | 通过 |
| Gemini 历史分页，保留已加载节点 | 7 | 4 | 46 | 23/23 | 通过 |

每个场景验证：历史加载到第 1 轮、46 条消息准确计数、23 个问题完整列出、两条相同文字的问题保持独立、首个问题排序、首个与中间问题跳转、搜索、全部消息模式、恢复到底部和计数栏可见。另模拟隐藏的重复 ChatGPT 时间轴、附件类提问和 Gemini 隐藏读屏文字。无网页运行时异常。JavaScript 语法检查通过。

公开的 DOM 结构参考（用于设计独立实现，并非复制其他扩展源码）：
- https://github.com/JoonJ14/ai-conversation-navigator/blob/main/DOM-REFERENCE.md （新版 ChatGPT 及 Gemini，含 2026 年 11 月的观测记录）
- https://github.com/rashidazarang/chatgpt-chat-exporter/blob/master/CLAUDE.md （反向滚动和历史分批加载记录）

待用户实测：实际 Chrome 扩展安装、账号的真实 ChatGPT/Gemini 页面、数百轮极长对话、不同分支切换及后续网页版本。不能将本地模拟测试等同于真实网页全面兼容性或服务器完整历史验证。
