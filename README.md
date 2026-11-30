# AI 对话索引 · ChatGPT & Gemini (`AI_Conversation_Index`)

> Chrome / Chromium **Manifest V3** 扩展（`v1.0.0`）—— 本地自动生成完整可加载对话的提问目录、消息计数、全文筛选与精准跳转，原生适配新版 **ChatGPT** 与 **Gemini** 的历史分页补载和虚拟列表挂载。
>
> *A lightweight, local-only Chrome Manifest V3 extension that builds a complete prompt outline, message counter, search filter, and jump-to-message sidebar for ChatGPT and Gemini — engineered for paginated history backfilling and virtualized DOM lists. Zero build step, zero API keys, zero external dependencies.*

---

## 核心特性

- **双平台原生适配**：支持 `chatgpt.com`、`chat.openai.com`（兼容新版气泡/会话单元及旧版 `role`/`turn` 属性）与 `gemini.google.com`（`user-query` / `model-response` 节点）。
- **历史自动补载与虚拟 DOM 兼容**：自动探测真实滚动容器及正向/反向滚动坐标，循环触顶触发分页加载，并通过重叠滚动窗口逐段扫描已卸载/临时挂载的消息，借助拓扑排序（`index-core.js`）维护准确顺序与坐标。
- **实时计数统计**：清晰显示「已索引消息总数 / 用户提问数 / AI 回复数」，自动过滤隐藏系统消息、工具调用、推理过程及未选中分支。
- **双视图与站内搜索**：
  - **全部提问**：按 `Q1`、`Q2`……顺序展示提问目录，支持点击跳转与长问题展开。
  - **全部消息**：展示提问与 AI 回复预览（回复预览约 600 字符），支持关键词实时搜索筛选。
- **卸载消息精准回定位**：当目标消息已被网站虚拟列表卸载出 DOM 时，会依据记录坐标与拓扑顺序自动滚动重新定位；若无法定位会明确提示失败，避免误跳到无关消息。
- **纯本地、零上传**：仅在当前网页内存中构建索引，不写入本地持久存储，不请求第三方接口，无遥测、无广告。

---

## 安装指南

无需编译、无需 Node/构建工具、无需任何 API Key：

### 方式一：`git clone`（推荐）

```bash
git clone https://github.com/Chanda666/AI_Conversation_Index.git
```

### 方式二：下载 ZIP

1. 在本仓库页面点击 **Code → Download ZIP** 并解压。
2. 确认解压后的文件夹内直接包含 `manifest.json`。

### 在 Chrome / Chromium 中加载

1. 在浏览器地址栏打开 `chrome://extensions/`。
2. 建议先禁用其他 ChatGPT / Gemini 导航类扩展，避免右侧栏或滚动控制相互干扰。
3. 开启右上角 **开发者模式（Developer mode）**。
4. 点击 **加载已解压的扩展程序（Load unpacked）**，选中整个 `AI_Conversation_Index` 文件夹。
5. 打开或刷新 ChatGPT / Gemini 的任意实际对话页面即可看到右侧索引面板。

---

## 使用说明

- **自动扫描与手动控制**：打开对话后默认自动扫描历史（扫描过程会临时移动网页滚动位置）；保持当前标签页在前台，扫描完成后会尝试恢复原阅读位置。用户手动滚动或操作页面会暂停扫描，可随时点击 **全量扫描** 重新开始。
- **快速跳转与折叠**：
  - 点击目录项跳转到对应提问/消息，长问题可点击右侧小箭头展开全文。
  - 点击 **最新** 回到对话末尾；点击减号收起侧栏，点击右侧 **索引** 按钮重新打开，也可通过浏览器工具栏的扩展弹窗一键切换显示状态。
- **切换对话与分支更新**：切换到其他对话时会自动清空旧索引并重新生成。若在同一对话地址内编辑问题、切换回答分支或重新生成回复，建议手动触发一次 **全量扫描**，避免旧分支记录残留。

---

## 项目结构

```text
AI_Conversation_Index/
├── manifest.json       # Chrome Manifest V3 扩展配置与站点匹配规则
├── index-core.js       # 本地索引核心：重叠窗口合并、坐标漂移补偿与拓扑排序
├── content.js          # 平台 DOM 识别、历史补载扫描、跳转定位与右侧栏 UI
├── popup.html          # 工具栏扩展弹窗界面
├── popup.js            # 工具栏弹窗开关逻辑
├── icons/              # 扩展图标（16 / 32 / 48 / 128 px）
├── TEST_REPORT.md      # Chromium + Playwright 本地模拟测试报告
├── README.md           # 项目文档
└── LICENSE             # MIT 开源协议
```

---

## 历史补载原理及边界

1. **多结构识别**：分别识别 ChatGPT 新版用户气泡、搜索单元、会话区域与旧版 `role`/`turn` 属性；Gemini 识别 `user-query` / `model-response` 等消息节点。
2. **顶部补载**：自动识别实际滚动容器与正常/反向滚动坐标，反复触顶等待历史分页加载；顶部稳定至少 **12 秒** 后进入下一阶段，若页面存在明确的「加载更早消息」按钮也会尝试触发。
3. **重叠窗口逐段扫描**：从头到尾以重叠滚动窗口逐段采集（含临时挂载节点），根据稳定 ID 去重，同时保留重复文字的独立提问；仅在已捕获的超长消息内部才会安全跨越部分滚动距离。
4. **拓扑排序与完整性检查**：依据观测到的页面窗口顺序构建有向图并执行拓扑排序，检测缺失、顺序冲突和缺少稳定 ID 等异常，扫描结束后尝试恢复原阅读位置。
5. **运行上限**：单次扫描最长约 **15 分钟**、逐段扫描至多 **5000 步**；若用户中断、切换标签页、滚动受阻或达到上限，会标记为未完成。极长对话可能需要较长扫描时间。

> **关于「全量扫描稳定」的说明**  
> 「全量扫描稳定」表示在当前浏览器 DOM 中，已扫描网站当前可提供的全部历史、顶部加载已稳定且未检测到内部一致性异常；它不代表服务器端对话总数的权威证明（网站未公开权威计数接口）。若服务器未返回部分历史、网页 DOM 结构变更、身份标记缺失、分支改动或加载耗时超出等待窗口，仍可能存在漏计。本扩展不会尝试绕过网站权限或读取隐藏消息。

---

## 隐私与权限说明

- **最小站点匹配**：内容脚本仅在 `https://chatgpt.com/*`、`https://chat.openai.com/*` 和 `https://gemini.google.com/*` 生效。
- **零外部通信**：不访问其他网站，不调用任何网络 API，不读取账号令牌、Cookie 或浏览历史；不含外部第三方库、广告或遥测。
- **纯内存索引**：所有索引数据仅保存在当前标签页内存中，不写入本地持久化存储，也不会上传；刷新或切换对话后自动重建。
- **声明**：本项目为独立制作的开源非官方扩展，尚未发布到 Chrome Web Store。

---

## 测试与验证范围

详细测试记录见 [TEST_REPORT.md](./TEST_REPORT.md)。  
当前 `v1.0.0` 已在 **Chromium + Playwright** 本地模拟 DOM 环境中完成 4 类典型场景（新版 ChatGPT 正向/反向滚动 + 虚拟挂载、旧版 ChatGPT、Gemini 历史分页）的自动化验证，尚未在真实登录态的 ChatGPT / Gemini 线上页面完成全场景端到端实测，欢迎提交 Issue 或 PR 反馈适配问题。

---

## License

MIT License — 详见 [LICENSE](./LICENSE)。
