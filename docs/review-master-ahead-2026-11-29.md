# master 领先提交审查报告

审查日期：2026-11-29

下文的复现记录对应审查时的 `9c63701`。当前工作区的处理结果见文末的[修复复核](#修复复核)。

本次确认 **4 个 P2 问题**，涉及日期范围输入丢失、动态校验规则失效、自动聚焦及编辑布局占位。建议修复后再发布相关编辑功能。现有测试通过，但未覆盖这些复现场景。

## 审查范围

当前分支是本地 `master`，因此实际比较的是本地 `master` 相对本地远程跟踪引用 `origin/master` 的领先提交，而不是 `master..HEAD`。

- 基线：`origin/master`，`efdd7f78c554395a88724c0050be38b1baa77844`
- 审查版本：`HEAD`，`9c6370103bb46ac484b2910b24b83558ab362662`
- 范围：`origin/master..HEAD`，共 4 个提交、87 个变更文件。
- 未执行远程 fetch；上述范围以本次本地 Git 引用为准。

| 提交      | 内容                                                                                |
| --------- | ----------------------------------------------------------------------------------- |
| `e6f36f1` | docs(site): expand composable API references and refresh branding                   |
| `fc3c627` | feat(table): support click-to-edit cells                                            |
| `569bba0` | feat(table): stabilize editing cell layout and add textarea control                 |
| `9c63701` | fix(table): avoid nested editCell wrappers and keep error tooltip on internal focus |

审查覆盖编辑状态与保存流程、两套预设的编辑渲染、宿主控件事件、公开类型、导出、依赖配置及文档契约。以下位置和行号均对应上述审查版本。

## 问题清单

### 1. [P2] 日期范围输入失焦时会丢失刚输入的日期

位置：[packages/table/src/controls.ts](../packages/table/src/controls.ts)，第 69–72 行。

**触发条件**

使用 Ant Design Vue 控件适配器，开启 `trigger: 'click'`，列编辑器为 `dateRange`；用户在日期输入框中手动修改日期，然后将焦点移到外部。

**复现步骤**

1. 初始范围为 `['2026-11-01', '2026-11-15']`。
2. 进入单元格编辑，将第一个输入框改为 `2026-11-02`。
3. 将焦点移到表格外的输入框。

实际结果：编辑会话退出，`onSave` 没有执行，数据仍为原来的范围。期望结果：提交包含新日期的范围。

真实 `ant-design-vue@4.2.6` 的 `DatePicker.RangePicker` 挂载测试记录到以下顺序：

```text
open(false)
cancel
change(['2026-11-02', '2026-11-15'])

onSave 调用次数：0
activeCells.size：0
最终源数据：['2026-11-01', '2026-11-15']
```

**原因与影响**

`popup-close` 策略在收到关闭事件时立即提交。然而 RangePicker 的手动输入失焦流程会先关闭弹层，再发布输入值。此时草稿仍等于基线，提交逻辑先按“未修改”取消编辑；随后到达的新值已无法写入草稿。现有延迟关闭处理只覆盖 `change` 策略。

**修复建议**

让 `popup-close` 提交等待宿主本轮值更新完成，并保留会话身份与重复提交保护。补充手动输入后失焦的真实组件回归测试，同时覆盖日历选择、确认按钮和取消路径。

**验证程度**：已用真实 Ant Design Vue RangePicker 在 Vitest/happy-dom 中复现；不是浏览器人工验收。临时测试对“应调用 onSave”的断言失败，日志同时确认输入被丢弃。

### 2. [P2] 点击提交仍使用激活时的旧列校验规则

位置：[packages/table/src/composables/useTableEditable.ts](../packages/table/src/composables/useTableEditable.ts)，第 247–249 行。

**触发条件**

`columns` 使用 ref/computed，单元格编辑期间重新生成相同 key 的列配置，并更新 `editor.validate`。

**最小复现**

```ts
const columns = shallowRef([
  { key: 'name', dataIndex: 'name', editor: { validate: () => undefined } },
])
const row = { id: 1, name: 'Alice' }
const edit = useTableEditable({
  rowKey: 'id',
  trigger: 'click',
  columns,
  controls: {},
  onSave: spy,
})

await edit.startCell(row, columns.value[0])
columns.value = [{ key: 'name', dataIndex: 'name', editor: { validate: () => 'New rule failed' } }]
edit.getCell({ record: row, column: columns.value[0] })!.onChange('Bob')
await edit.commitCell(1) // 实际 true；期望 false
```

**原因与影响**

活动会话保存了激活时的 `column` 对象，提交始终调用 `validateFields(draft, state, [session.column])`。界面和 `getCell()` 已使用新列，提交却执行旧校验；新规则拒绝的值仍会进入 `onSave`。普通行保存读取当前 `fields()`，因此同一份配置在两种保存入口下行为不一致。

**修复建议**

提交时通过 `columnKey` 从当前列配置解析活动列，并明确列被移除或编辑器被撤销时的处理。补充编辑中替换响应式列配置的回归测试。

**验证程度**：已运行源码复现，渲染组件使用桩替代。结果为旧校验执行 1 次、新校验执行 0 次、`onSave` 执行 1 次、无错误。

### 3. [P2] 自动聚焦可能选中隐藏占位层中的元素

位置：[packages/table/src/components/TableEditableCell.tsx](../packages/table/src/components/TableEditableCell.tsx)，第 73–76 行。

**触发条件**

使用默认 `stable` 布局和点击编辑，展示插槽或字段 renderer 中包含匹配聚焦选择器的节点，例如 readonly input 或设置了 `tabindex` 的元素。

**复现步骤**

1. 在 `VTableEditCell` 默认展示插槽中渲染 readonly input。
2. 注册一个独立输入框作为实际编辑器。
3. 点击进入编辑。

实际结果：`focus()` 被调用在隐藏展示副本中的 input 上，真正的编辑输入框没有获得自动聚焦。

**原因与影响**

`activate()` 在整个 `TableEditFrame` 根节点内查找第一个匹配元素，而 stable 布局的隐藏占位层排在实际控件层之前。选择器没有排除占位层，导致用户进入编辑后不能直接输入；依赖聚焦打开的宿主弹层也可能受影响。

**修复建议**

通过控件层 ref 或明确的控件层标识限定搜索范围，使自动聚焦只针对实际编辑器。不要依赖隐藏占位内容中不存在可聚焦节点。

**验证程度**：已在 `antdv`、`element-plus` 两套预设下用临时组件测试复现。focus spy 均记录到隐藏展示 input，实际编辑 input 未收到调用；未用真实浏览器测量焦点表现。

### 4. [P2] 稳定布局占位内容丢失 transformCellText 的转换结果

位置：[packages/table/src/composables/useTableEditable.ts](../packages/table/src/composables/useTableEditable.ts)，第 512–517 行，尤其第 514 行。

**触发条件**

表格通过 `transformCellText` 转换展示文本，同时使用 stable 编辑布局。

**复现步骤**

1. 原始字段值为 `'A'`。
2. 配置 `transformCellText`，将该值展示为 `'A long display label for A'`。
3. 点击进入编辑，检查隐藏占位层内容。

实际结果：进入编辑前显示完整标签，进入编辑后隐藏占位文本只有 `'A'`。

**原因与影响**

`bodyCell` 收到的是转换后的展示文本，但 `displayCell()` 通过 `getField(record, dataIndex)` 重新取原始值，没有保留或重做 `transformCellText`。隐藏层承担固有尺寸计算，因此它不再代表编辑前的内容；自动列宽或换行行高可能发生变化，违背 stable 布局保留展示尺寸的行为。

**修复建议**

保留激活时的完整展示上下文，或对原始快照应用与表格一致的文本转换流程。占位内容仍应保持基于编辑前快照，避免随输入变化。

**验证程度**：已在两套预设下通过组件测试确认“编辑前完整标签、编辑后占位仅为 A”。本次未进行真实浏览器像素测量，因此没有声称已测得具体列宽或行高变化。

## 验证记录与边界

| 检查                                                                                         | 结果                                     |
| -------------------------------------------------------------------------------------------- | ---------------------------------------- |
| `pnpm exec vitest run --project table --project theme --project vtable-guild --project site` | 70 个测试文件、1259 个测试全部通过       |
| `pnpm type-check`                                                                            | 15 个 Turbo 任务成功，其中 14 个命中缓存 |
| `git diff --check origin/master...HEAD`                                                      | 通过                                     |
| 日期范围真实组件临时测试                                                                     | 预期保存断言失败，确认问题 1             |
| 动态列校验源码复现                                                                           | 新校验未执行且保存成功，确认问题 2       |
| 两套预设的聚焦、占位临时测试                                                                 | 4 个预期正确行为断言失败，确认问题 3、4  |

测试通过表示现有覆盖范围内未发现失败，不表示上述边界行为正确。临时复现测试用于确认问题，整理报告时已清理，未作为正式测试加入项目。

本次没有另行执行全量 lint、独立全量构建或真实浏览器交互验收。类型检查所依赖的构建任务由 Turbo 处理，其缓存结果不能表述为本次重新完整构建。

本次交付为审查报告，尚未修复以上问题，也未创建提交。审查开始时工作区干净；整理报告时另有 `VTablePrebuiltCssMode.test.ts`、`VirtualTableBody.tsx` 和两套预设 `table.ts` 的未提交改动。这些改动不属于上述 4 个提交的审查范围，本次未改写或回退它们。

## 修复复核

| 问题         | 修复后的行为                                                                                                                               | 回归验证                                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 日期范围失焦 | Ant Design Vue 日期范围编辑器收到外部鼠标按下导致的关闭请求后，保持弹层到输入框处理完失焦，再提交宿主发布的新值。                          | Chrome 158 中逐键输入 `2026-11-02` 后，分别点击表外和另一编辑单元格，两条路径都只保存一次，最终范围均为 `['2026-11-02', '2026-11-15']`。真实组件回归还覆盖日历选择、带时间范围的确认按钮和 Escape 取消。 |
| 动态列校验   | 提交时读取当前列的字段校验规则。移除列、撤销编辑器或将相同列键改绑到其他字段时，取消旧的单元格编辑。借用的行草稿恢复到进入单元格时的状态。 | 替换为拒绝规则后保留草稿并显示字段错误，再换成通过规则后可提交并切换单元格。                                                                                                                             |
| 自动聚焦     | 只在实际编辑控件层查找焦点目标。                                                                                                           | 两套预设都覆盖含只读输入框的展示插槽，以及 `stable` 和 `flow` 布局。                                                                                                                                     |
| 稳定布局占位 | 用编辑前的记录按表格相同的 `transformCellText` 流程计算占位文本。                                                                          | 两套预设覆盖点击编辑、手动行编辑和手写 `VTableEditShell`，包括修改草稿的关联字段。                                                                                                                       |

Chrome 158 实测使用 1280 × 720 视口、580 px 宽的自动布局表格和预构建 CSS。两套预设中，点击后实际编辑输入框均获得焦点。编辑前、进入编辑后、输入长草稿后，两列宽度均为 346.97 px 和 233.03 px。Ant Design Vue 行高保持 48 px，Element Plus 行高保持 40 px。

全量 Vitest 共 83 个文件、1361 项测试通过。本机使用 Node 26.13.1，运行时设置 `NODE_OPTIONS=--no-experimental-webstorage`，让 happy-dom 为已有的 REPL 测试提供 `localStorage`。

`pnpm type-check` 的 15 项任务全部通过，其中 11 项命中缓存。`pnpm build` 的 8 项任务全部通过，其中 6 项命中缓存。`git diff --check` 通过。默认 `pnpm lint` 在 `.turbo/` 和 `output/` 下已有的本地脚本和浏览器文件中报告 578 个错误、204 个警告。排除这两个目录后，ESLint 通过。
