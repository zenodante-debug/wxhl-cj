# Batch 2 任务单：论坛 01~04 优化 + 方案 1 聊天变量持久化

Batch 1 已通过审查与 53/53（850/850）单测验收。请立即执行联合方案的 **Batch 2**（改码 + 补单测 + 跑通测试）。

## 硬红线
1. 仅修改 `src/wxhl-003/` 下的源码与测试；严禁改动 `dist/`、`13.1-攻防重构/05-等级成长版/`、基线文件及 Batch 1 无关代码。
2. 变量结构 0 改动（兼容 `C:\Users\zero\Downloads\酒馆助手脚本-变量结构-12.0.json`）：严禁把论坛缓存塞进 `stat_data`；统一存酒馆聊天变量 `{ type: 'chat' }` 的顶层独立键 `wxhl003_forum`（与 `stat_data`、`wxhl003_crafting` 平级，严格参照 `src/wxhl-003/crafting/store.ts` 的读-并-写模式）。
3. 保持公共 `extractJSON` 行为不变（论坛容错解析独立建 `src/wxhl-003/forumParser.ts`）；禁用 `pnpm`（测试用 `npx vitest run`）。
4. 可用简短只读 Python 核对 `C:\Users\zero\Downloads\14.0_.json` 中「✍️ 文风」预设文案与交互细节，绝不引入外版全局键 `wxhl003_forum_cache_v1`。

## 全部任务清单
1. **01 · 论坛标题、空回与残缺容错解析**（新增 `src/wxhl-003/forumParser.ts`，接入 `store.ts`）：
   - 兼容数组直出及 `threads` / `posts` / `list` / `帖子` 容器键，兼容中英文字段（`title`/`标题`、`author`/`作者`、`preview`/`summary`/`content`/`摘要`/`正文`/`内容`、`replies`/`replyCount`/`回复数`、`time`/`时间`、`tag`/`标签` 等）。
   - 标题缺失时用正文/摘要首句补齐；剔除空帖、纯占位符（如无标题/待定/.../空白）及重复帖。
   - 列表刷新目标 8 条、最低 6 条有效帖；若首次解析不足 6 条，仅针对缺失名额发起定向补缺（有重试上限），严禁用 1 条有效帖清空整个分区。
   - 仅在校验通过后整体替换当前分区列表；最终仍失败时保留旧列表并明确报错。
2. **02 · 必含玩家帖（固定前 2 条）**（`store.ts`、`forumPrompts.ts`、`App.vue`）：
   - 开关 `requirePlayerPosts` 随聊天持久化在 `wxhl003_forum` 中，**默认关闭（`false`）**。
   - 开启时：固定前 2 个槽位专门生成与玩家相关的帖子，且这 2 条计入总条数（总计 6~8 条，其余为普通分区帖）。
   - 素材优先取有效 `influenceEvents`：多条事件尽量分散到 2 帖；仅 1 条事件时用两个不同视角；无事件时取当前角色档案与近期剧情摘要（限制上下文长度）。
   - 解析后必须程序校验前 2 帖是否有效关联玩家（姓名/称号/事迹/档案关键词），不达标仅定向补位该槽位，严禁用普通帖顶替或捏造事实。
   - 关闭时保持现行分区筛选逻辑。
3. **03 · 玩家影响单条删除 + 方案 1 聊天变量持久化**（新增 `src/wxhl-003/forumStorage.ts`，接入 `store.ts`、`App.vue`）：
   - `App.vue` 玩家影响面板为每条事件增加单条删除按钮，保留原有「清空全部」，操作后立即同步持久化。
   - 聊天变量键 `wxhl003_forum` 结构：`{ version: 1, threads, influenceEvents, requirePlayerPosts }`。
   - 读写严格采用读-并-写（读取最新 `getVariables({ type: 'chat' })`，合并写入 `wxhl003_forum`，绝对保留 `stat_data`、`wxhl003_crafting` 及其他顶层键）。
   - 挂载初始化必须先加载再允许写入；单次注册 `CHAT_CHANGED`（卸载解绑），切换聊天时清空旧帖子详情/草稿/进行中状态并重新加载新聊天的 `wxhl003_forum`。
   - 所有异步请求（刷新分区、展开详情、拉取回复、提取玩家影响等）绑定 `(chatId, switchEpoch, requestId)`，覆盖成功/异常/`finally` 全路径，彻底防止 A→B 或 A→B→A 异步回包串档。
   - 覆盖全部变更的持久化：AI 刷新、展开详情、加载回复、玩家手动发帖、玩家手动回复、提取/单删/清空影响、切换 `requirePlayerPosts`。
   - 容量防膨胀：每分区最多缓存 8 条 AI 生成帖、每帖最多 30 楼、影响事件上限 30 条、序列化总大小上限 512 KiB（超限时优先裁剪最旧的 AI 帖子详情，再裁剪最旧的 AI 生成帖，保护玩家手发帖与手发回复）。
4. **04 · 自定义文风（✍️ 文风）**（`store.ts`、`forumPrompts.ts`、`App.vue`）：
   - 在论坛界面提供「✍️ 文风」入口，支持预设选择、自定义编辑、保存、恢复默认及空白自动回退到默认贴吧风格。
   - 自定义文风存进现有全局 `wxhl003_settings`（跨聊天共享）。
   - 覆盖 `forumPrompts.ts` 的全部三处提示词：`buildRefreshPrompt`、`buildThreadDetailPrompt`、`buildRepliesPrompt`；仅在开启相关功能时追加必要上下文并控制长度。
5. **补齐并跑通单测**：
   - 更新 `src/wxhl-003/__tests__/forumPrompts.test.ts`。
   - 新增 `src/wxhl-003/__tests__/forumParser.test.ts`、`src/wxhl-003/__tests__/forumStore.test.ts`、`src/wxhl-003/__tests__/forumStorage.test.ts`。
   - 重点覆盖：空数组、缺标题首句补齐、占位过滤、纯中文键、补缺成功/失败保留旧帖、前 2 条玩家帖校验（多事件/单事件双视角/无事件档案兜底/单槽补位）、影响单删与清空、自定义文风三处提示词与空白回退、`CHAT_CHANGED` 切档、A→B→A 异步防串档、容量裁剪保护玩家原创、写 `wxhl003_forum` 不破坏 `stat_data` 和 `wxhl003_crafting`。
   - 运行 `npx vitest run src/wxhl-003/__tests__/` 确保全部通过（含 Batch 1 全部用例零回退）。

完成后输出精炼报告：修改/新增文件、关键实现要点、实测结果、遗留风险。
