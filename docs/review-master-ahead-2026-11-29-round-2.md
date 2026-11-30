# master 领先改动复审报告（第二轮）

复审日期：2026-11-29

**结论：本轮未发现需要新增报告的确定性问题。上轮 4 个 P2 问题均已修复，可在本轮源码审查与自动化回归验证范围内关闭。**

本轮重新运行的全量 Vitest 为 **83 个文件、1361 个测试全部通过**；类型检查为 **15 个任务成功，13 个命中缓存**。本轮未重复真实浏览器交互和像素测量，不将上一轮修复记录中的浏览器结果算作本轮执行。

## 复审范围

- 当前分支：`master`。
- 当前 HEAD：`9c6370103bb46ac484b2910b24b83558ab362662`，与上轮审查版本一致。
- 本地 `origin/master` 基线：`efdd7f78c554395a88724c0050be38b1baa77844`。
- 本轮重点：HEAD 之后尚未提交的修复，包括 19 个已跟踪文件的工作区改动，以及新增的真实宿主组件测试 `playground/src/__tests__/editable-range-picker.test.ts`。
- 历史问题依据：[第一轮审查报告](./review-master-ahead-2026-11-29.md)。该文件已有的“修复复核”内容作为待核对记录，本轮独立检查源码并执行测试。

本次复审检查了弹层关闭与值更新顺序、动态列校验与会话匹配、占位层及焦点目标、两套预设和虚拟列相关样式改动，以及公开类型和中英文文档的一致性。没有修改修复实现，也没有创建提交。

## 上轮问题关闭情况

| 上轮问题                           | 本轮结论 | 主要依据                                                                                   |
| ---------------------------------- | -------- | ------------------------------------------------------------------------------------------ |
| P2：日期范围手动输入失焦后丢失     | 已修复   | 延迟关闭提交，并在非受控 Ant Design Vue 日期范围失焦期间暂时保持弹层；真实宿主组件测试通过 |
| P2：点击提交使用旧列校验           | 已修复   | 提交时从当前列配置解析规则；规则替换、移除编辑器和字段重绑的回归测试通过                   |
| P2：自动聚焦误选隐藏占位元素       | 已修复   | 聚焦搜索限制在实际编辑控件容器内；两套预设及 stable/flow 测试通过                          |
| P2：占位内容丢失 transformCellText | 已修复   | 展示与编辑占位共用文本转换流程，基于原始记录计算；点击、手动编辑和手写 Shell 测试通过      |

### 1. 日期范围输入的关闭与提交流程

主要位置：

- [TableEditableCell.tsx](../packages/table/src/components/TableEditableCell.tsx)，第 59–70 行及控件桥接部分。
- [controls.ts](../packages/table/src/controls.ts)，日期控件的 `keepOpen` 分支。
- [editable-range-picker.test.ts](../playground/src/__tests__/editable-range-picker.test.ts)。

`popup-close` 不再立即读取草稿提交，而是等待宿主当前轮值更新。对于非受控 Ant Design Vue `dateRange`，外部鼠标按下触发关闭后，会短暂保持展开，使输入框完成失焦提交，避免宿主提前重置手动输入的文本。重新打开、取消、重新激活和组件卸载会清理待执行的关闭操作。

本轮核对了实际 RangePicker / usePickerInput 源码的事件顺序，并运行了真实宿主组件回归。覆盖项包括：

- 手动输入后直接移出焦点，以及外部 mousedown 后移出焦点。
- 直接切换到另一编辑单元格，确保只保存一次。
- 校验失败后关闭弹层，再修改输入并成功保存。
- 普通日期范围的日历选择，以及带时间范围的确认按钮。
- Escape 丢弃尚未确认的手动输入。

上述测试全部通过。它们运行于 Vitest/happy-dom，属于真实组件挂载测试，不等同于真实浏览器交互验收。

### 2. 响应式列配置和动态校验

主要位置：[useTableEditable.ts](../packages/table/src/composables/useTableEditable.ts)，`matchesColumn()` 和第 241–278 行。

提交时通过列键和规范化字段路径，从当前 `fields()` 解析活动列，而非继续使用激活时保存的列对象。失败提交记录同时包含草稿版本和校验函数，替换失败规则后可以重新尝试提交。

本轮通过的回归覆盖：

- 将原校验替换为拒绝规则，阻止保存并保留字段错误。
- 再替换为允许规则，重新提交并切换单元格。
- 移除列、移除 editor 或设为 false 时，提交转为取消。
- 同一列键重绑字段时，取消旧单元格编辑，保留正确的原始记录或借用草稿。
- 显式列键下等价字段路径的识别，以及隐式列键的区分。

移除列后的取消发生在提交或切换时，与新增中英文文档的描述一致。本轮未发现需要额外报告的状态回归。

### 3. 编辑器自动聚焦

主要位置：

- [TableEditFrame.tsx](../packages/table/src/components/TableEditFrame.tsx)，第 44–48 行及实际控件容器。
- [TableEditableCell.tsx](../packages/table/src/components/TableEditableCell.tsx)，第 85–88 行。

编辑壳通过 `control` 暴露实际控件容器，自动聚焦仅在该容器内查找目标，隐藏占位内容不再参与选择。

[VTableEditCell.test.ts](../packages/table/src/components/VTableEditCell.test.ts) 中的回归测试在 `antdv` 和 `element-plus` 两套预设下，分别验证 `stable` 和 `flow` 布局。即使展示插槽包含 readonly input，实际编辑输入框也能成为 `document.activeElement`。全部通过。

### 4. 原始展示内容与稳定布局占位

主要位置：

- [TableEditFrame.tsx](../packages/table/src/components/TableEditFrame.tsx)，第 50–60 行。
- [cell.ts](../packages/table/src/utils/cell.ts)，`transformBodyCellText()`。
- [VTableEditShell.vue](../packages/table/src/components/VTableEditShell.vue)。

正常单元格与编辑占位共用 `transformBodyCellText()`；编辑占位从原始记录读取字段，再执行表格相同的转换函数。`VTableEditShell` 也接入这条路径。

[TableEditLayout.test.ts](../packages/table/src/components/TableEditLayout.test.ts) 的新增回归在两套预设下覆盖点击编辑、手动行编辑、手写 Shell，以及转换依赖其他字段的场景。草稿值和关联字段改变后，占位仍显示原始记录的转换结果。全部通过。

本轮确认了占位数据与 DOM 行为；未重新测量真实浏览器中的列宽、行高或文本框尺寸。

## 其他改动检查

两套主题为 th / td 增加 `box-border`，虚拟列 spacer 增加 `border: 0`。源码审查与现有测试未显示明确回归；新增预构建 CSS 测试覆盖两套预设的类名输出，但类名断言本身不构成像素测量。

新增 `TableControlCellEditBridge.closingPopup` 在源码类型和站点类型声明中保持一致。中英文文档对列配置变化后的提交行为描述一致。

## 本轮验证记录

| 检查                                               | 本轮结果                                 |
| -------------------------------------------------- | ---------------------------------------- |
| 全量 Vitest：`pnpm exec vitest run --maxWorkers=2` | 83 个测试文件、1361 个测试通过，退出码 0 |
| `pnpm type-check --output-logs=errors-only`        | 15 个任务成功，13 个命中缓存，退出码 0   |
| `git diff --check`                                 | 通过                                     |
| 修复实现和新增测试的源码审查                       | 未发现新的确定性问题                     |
| 独立全量 build / lint                              | 本轮未另行执行                           |
| 真实浏览器交互及像素测量                           | 本轮未重复执行                           |

测试环境为 Node `26.13.1`。运行全量 Vitest 时设置 `NODE_OPTIONS=--no-experimental-webstorage`，使 happy-dom 提供测试所需的 localStorage。

首次沙箱内启动被 pnpm 的版本解析网络请求阻断，测试未开始；经执行权限放行后重新运行并获得以上成功结果。该启动失败未计入测试通过次数。测试日志中存在 CDN 故障路径用例输出的 socket / 503 信息，但最终所有测试通过。

第一轮报告“修复复核”中记录的 Chrome 实测、独立 build 和 lint 结果属于此前修复阶段记录；本报告没有将它们表述为本轮重新执行的检查。

本轮只新增此复审文档，修复代码和第一轮报告均保持原状。结论针对当前尚未提交的工作区修复，后续实现若有变化，应按变化范围重新核查。
