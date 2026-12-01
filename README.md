# AI 对话索引 · ChatGPT & Gemini (`AI_Conversation_Index`)

> Chrome / Chromium **Manifest V3** 扩展（当前版本：**`v1.1.0`**）—— 本地对话索引、多重身份稳定去重、限时可断点续扫历史、消息搜索与精准跳转，适配新版 **ChatGPT** 与 **Gemini**。
>
> *A lightweight, local-only Chrome Manifest V3 extension (`v1.1.0`) for ChatGPT and Gemini — featuring multi-key identity deduplication, silent initial indexing, time-budgeted resumable history backfilling, search, and jump-to-message navigation. Zero build step, zero API keys, zero external dependencies.*

---

## v1.1.0 版本更新亮点（相对 v1.0.0）

针对 v1.0.0 在实际使用中暴露出的 **重复计数**（ChatGPT 重渲染时临时 DOM 节点编号变化导致 Q5/Q6 等重复）与 **长对话扫描耗时过长、频繁滚动引发卡顿** 两个核心问题，`v1.1.0` 重新设计了消息身份识别与扫描机制：

| 功能 | 旧版 `v1.0.0` | 新版 `v1.1.0` |
| --- | --- | --- |
| 消息去重 | 单一 ID | **多重 ID、位置及前后上下文联合识别** |
| 相同文字的真实提问 | 独立记录 | 继续保留（不同真实 ID 绝不误合并） |
| 单次手动扫描上限 | 15 分钟 | **25 秒**（最多 90 个分段窗口） |
| 自动扫描上限 | 15 分钟 | **8 秒，默认关闭、可选开启** |
| 打开对话行为 | 强制滚动补载 | **默认静默生成目录**，不打断阅读 |
| 网页持续加载 | 反复等待和滚动 | **超时主动暂停**（持续忙碌约 5.5 秒暂停） |
| 再次扫描 | 从头开始 | **保留索引与扫描断点，支持「继续补扫」** |
| 手动停止 | 停止当前扫描 | **保留已建索引与扫描断点** |
| 页面性能 | 反复提取消息 | **文本缓存（DOM 变更失效）、降低扫描与重绘频率** |

> 核心改进：**如果当前网页已经包含全部消息，就不再逐屏滚动读取；只有历史尚未加载或者消息被虚拟化卸载时，才主动补扫。**
> 完整更新记录见 [CHANGELOG.md](./CHANGELOG.md)。

---

## 安装与从 v1.0.0 更新

无需编译、无需安装依赖、无需任何 API Key。

### 下载新版

- **方式一（推荐）**：前往 [GitHub Releases](https://github.com/Chanda666/AI_Conversation_Index/releases/latest) 直接下载 `AI_Conversation_Index_v1.1.0.zip` 并解压到独立目录。
- **方式二**：克隆本仓库：
  ```bash
  git clone https://github.com/Chanda666/AI_Conversation_Index.git
  ```

### 在 Chrome / Chromium 中安装或更新

1. 打开 `chrome://extensions/`。
2. **如果曾安装旧版 v1.0.0，请先禁用或移除旧版插件**（同时建议禁用其他 ChatGPT / Gemini 导航扩展，避免互相干扰）。
3. 开启右上角 **开发者模式（Developer mode）**。
4. 点击 **加载已解压的扩展程序（Load unpacked）**，选择包含 `manifest.json` 的 `AI_Conversation_Index` 文件夹。
5. 确认扩展详情版本号显示 **`1.1.0`**，然后强制刷新已打开的 ChatGPT / Gemini 页面（Mac：`Command + Shift + R`，Windows/Linux：`Ctrl + Shift + R`）。

> 旧版索引仅存于旧标签页内存中，刷新后新版会直接基于当前页面重新建立目录，不会继承旧版重复记录。

---

## 使用说明

- **默认静默索引**：打开对话后默认仅静默索引当前网页已加载的消息，不强制滚动，不占用阅读位置。
- **目录、计数与搜索**：右侧面板显示「已索引消息数 / 用户提问数 / AI 回复数」；「全部提问」列出 `Q1`、`Q2`……（长提问可展开），「全部消息」附带 AI 回复预览（最多约 600 字符），支持关键词搜索、点击定位与高亮。
- **限时补载与断点续扫**：
  - 如需找回早期未加载的历史，点击 **「补载历史」**（单次手动预算约 **25 秒**、最多 90 个分段窗口）。
  - 若达到时间上限、页面加载过慢或手动停止，插件会**保留当前已建索引与扫描断点**，点击 **「继续补扫」** 即可接着补齐，超长对话可分次完成而无需从头重来。
  - 若希望打开对话时自动短时补载，可勾选底部 **「打开对话时快速补载（8 秒）」**（每次上限 8 秒，不无限续跑；当前标签页切换对话沿用，刷新后恢复默认关闭）。
- **停止与快捷操作**：点击 **「停止」** 或主动滚轮/键盘/点击页面/切换标签页会优先中止程序滚动；点击 **「最新」** 回到末尾，点击减号或工具栏扩展图标可收起/展开侧栏。需要彻底清空当前对话索引时刷新页面即可。

---

## 项目结构

```text
AI_Conversation_Index/
├── manifest.json         # Chrome Manifest V3 清单（v1.1.0）
├── index-core.js         # 本地索引与多重身份去重核心、拓扑排序与坐标对齐
├── content.js            # 平台 DOM 识别、静默扫描、限时断点补扫与右侧栏 UI
├── popup.html            # 工具栏扩展弹窗界面
├── popup.js              # 工具栏弹窗开关逻辑
├── icons/                # 扩展图标（16 / 32 / 48 / 128 px）
├── tests/
│   ├── core.test.cjs     # 10 项核心去重与排序单元测试（Node.js）
│   └── browser_test.py   # 6 项 Chromium + Playwright 页面级回归测试
├── TEST_REPORT.md        # 详细回归测试说明与结果
├── CHANGELOG.md          # 版本更新日志
├── README.md             # 项目说明文档
└── LICENSE               # MIT 开源协议
```

---

## 身份去重与补载原理

1. **多重身份别名与上下文联合去重**：保留所有可用的真实消息 ID、turn ID、搜索单元 ID 等别名，而非每次渲染只择其一；弱身份结合内容、位置、前后锚点与单次窗口一对一匹配进行协调；不同真实消息 ID 的同文提问绝不按文字合并。
2. **多平台与虚拟化兼容**：支持 ChatGPT 正向/反向滚动、旧式 `role` 节点、新式气泡/turn/search 节点及 Gemini 的 `user-query` / `model-response` 节点；完整挂载区域快速跨越，虚拟化卸载区域逐段扫描。
3. **防卡顿节流**：顶部仅在必要时触发边界滚动，持续忙碌约 5.5 秒主动暂停，顶部连续安静约 1.8 秒后进入扫描；缓存已提取的消息文本并在对应 DOM 变化时失效，降低被动扫描与重绘频率。

---

## 测试结果与回归验证

v1.1.0 通过了 **10 项核心单元测试**（`node tests/core.test.cjs`）和 **6 项 Chromium 页面级模拟测试**（`python tests/browser_test.py`），详细报告见 [TEST_REPORT.md](./TEST_REPORT.md)：

| 测试项目 | 结果 |
| --- | --- |
| 同一消息反复重新渲染 | 通过，无重复计数 |
| 用户确实发送两次相同问题 | 通过，保留两条 |
| 消息 ID / 身份类型发生变化 | 通过 |
| ChatGPT 历史分页及虚拟化（正向 / 反向） | 46 / 46 条 |
| Gemini 历史分页 | 46 / 46 条 |
| 网页持续加载不结束 | 超时自动暂停 |
| 手动停止后继续扫描 | 通过 |
| 80 轮超长对话断点续扫 | 160 / 160 条 |
| 历史问题点击跳转 | 通过 |

### 本地运行测试

```bash
# 运行 10 项核心单元测试（需 Node.js）
node tests/core.test.cjs

# 运行 6 项 Chromium 页面级回归测试（需 Python + Playwright + Chromium）
python3 tests/browser_test.py
```

---

## 隐私、计数边界与当前限制

- **纯本地运行**：仅在 `chatgpt.com`、`chat.openai.com`、`gemini.google.com` 运行；不请求第三方网络接口，不读取账号令牌或 Cookie，不存储或上传对话；索引与断点仅存于当前标签页内存，刷新即清空。
- **计数边界**：统计当前分支下网页中可发现的用户提问与 AI 回复，不包含系统消息、隐藏推理、工具调用及未选中分支。「本地扫描已稳定」仅表示本地扫描过程未见异常，不代表服务器端权威总数。
- **当前限制**：测试环境无法访问真实登录态网页，因此尚不能保证所有真实页面中的重复现象已 100% 消除；同时当网页主线程被网站自身完全阻塞时，所有 JS（含停止事件与时间预算检查）均需等待主线程恢复后方能执行。如遇到问题，欢迎提交 Issue 并附上平台、版本号、计数/状态截图及是否为超长对话（无需提供任何凭据或私密对话内容）。

---

## License

MIT License — 详见 [LICENSE](./LICENSE)。
