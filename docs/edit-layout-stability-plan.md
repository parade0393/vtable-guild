# 编辑态布局稳定性：计划与执行文档

- 日期：2026-11-27
- 基线：`vtable-guild` `master` @ `fc3c627`（feat(table): support click-to-edit cells）
- 状态：阶段 0–5 已实施完成并提交库侧变更（`569bba0`，2026-11-28），记录见第 12 节。实现与本文第 3、5 节的原始设计有几处偏差，以第 12 节为准
- 验证应用：`accesshub-web`（通过 `link:` 消费 `@vtable-guild/vtable-guild` 的构建产物）

## 1. 背景与目标

在 `accesshub-web` 自测时，单元格进入编辑态会让表格布局抖动：列宽被重新分配，行被撑高。问题出在编辑单元格自身的结构上，每个使用方都会遇到，所以在组件层解决。

目标：

1. 进入和退出编辑时，列宽不变、行高不变。`auto` 和 `fixed` 两种布局都要满足。
2. 默认生效，使用方不用改代码。保留一个开关可以退回现状。
3. 校验错误出现时，提供一种不撑高行的展示方式。
4. 手写控件的 `useTableEdit` 流程也能用上同一套布局。

本文中的几个名词：

| 名词   | 含义                                                                       |
| ------ | -------------------------------------------------------------------------- |
| 占位层 | 编辑态下保留的一份不可见的展示内容，单元格的宽高由它决定（代码里叫 sizer） |
| 控件层 | 真正的输入控件，叠在占位层上，自身不参与单元格尺寸计算                     |
| 外扩   | 控件层用负的上下外边距伸进单元格的上下内边距里，从而不撑高行               |
| 编辑壳 | 由「占位层 + 控件层 + 错误信息」组成的那层网格容器                         |

## 2. 实测现状与根因

### 2.1 实测数据

环境：`accesshub-web` 开发服务器，Chrome，antdv 预设，large 尺寸。列宽单位 px，随视口变化，只用于同一视口下的前后对比。

| 页面     | 布局                     | 编辑前                               | 编辑后                               |
| -------- | ------------------------ | ------------------------------------ | ------------------------------------ |
| 用户管理 | fixed（`width: 1400px`） | 行高 71                              | 行高 71，列宽不变，控件 118×32       |
| 角色管理 | fixed（`width: 1000px`） | 行高 57                              | 行高 65，列宽不变                    |
| 行草稿   | auto                     | 624 / 624 / 240，行高 73             | 973.2 / 274.8 / 240，行高不变        |
| 列编辑器 | auto                     | 497.4 / 497.4 / 493.2，行高 55       | 715.8 / 387.7 / 384.4，行高 65       |
| 字段转换 | auto                     | 240 / 302.1 / 510.1 / 435.8，行高 54 | 240 / 504.8 / 240.7 / 502.5，行高 64 |

### 2.2 三个抖动来源

1. **列宽**。`table-layout: auto` 下列宽由内容的固有宽度决定。进入编辑后，单元格内容从文本换成了控件，固有宽度变了，整张表重新分配列宽。这是内容替换，方向不固定：姓名很长时，同一列在展示态是 777.6，进入编辑反而缩到 715.8。
2. **行高**。antdv 默认控件高 32px，一行文本高 22px。只要这一行里没有别的更高的内容，行就会被撑高 10px（55 → 65）。
3. **校验错误**。内联错误文案占一行（22px 文本 + 2px 间距），行从 65 再涨到 89。

布局模式的判定规则在 `packages/table/src/Table.tsx:954`：显式传了 `tableLayout` 就用它；否则只要有 `scroll.x`、`scroll.y`、固定列或省略列，就是 `fixed`；其余是 `auto`。

### 2.3 对最初判断的两处修正

- 用户管理页不抖，不是因为行高刚好等于控件高度。它是 `fixed` 布局，列宽本来就不变；头像列的上传框让行内容高度达到 38px，已经高过 32px 的控件，所以行高也不变。
- 只把布局改成 `fixed` 不够。实验中强制 `fixed` 后列宽稳定在 `[496, 496, 496]`，但行高仍然 55 → 65。

## 3. 方案概述

### 3.1 做法

> 实施时叠放方式由单格网格改成了可换行的 flex 容器，见 12.1。下面保留原始设计的描述，两层的职责没有变。

编辑态的单元格改成一个单格网格，里面叠放两层：

- **占位层**：一份不可见的展示内容（`visibility: hidden`，不响应鼠标）。它的宽高就是展示态的宽高，单元格的尺寸由它决定。
- **控件层**：和占位层放在同一个网格格子里，垂直居中。加 `contain: inline-size`，让它对单元格的固有宽度贡献为 0。再加负的上下外边距，让控件伸进单元格的上下内边距，不撑高行。

```
td（上下内边距 16px）
└─ 编辑壳（grid）
   ├─ 占位层  ← 决定宽高，不可见
   └─ 控件层  ← 叠在同一格，contain: inline-size，上下负外边距
```

只做 `contain: inline-size` 而不放占位层是不行的：实验里列宽会塌到只由表头决定（497，应为 778）。

### 3.2 行高公式

记单元格上下内边距为 `pad`，控件与行边缘保留的最小间隙为 `inset`（默认 2px）：

```
行内容高度 = max(展示内容高度, 控件高度 − 2 × (pad − inset))
```

只有当 `控件高度 + 2 × inset > 展示内容高度 + 2 × pad` 时，控件才会撑高行。

### 3.3 原型结果

原型是在应用页面上注入 CSS 和 DOM 做的，只在 Chrome + antdv 预设下验证过。

列编辑器页（auto 布局）：进入编辑后列宽保持 `[777.6, 356.7, 353.7]`，行高保持 `[55, 55, 54]`，控件 744.6×32，距行上下边缘 11 / 12px。

各尺寸下的行高（`inset` 为 2px）：

| 预设         | 尺寸   | 上下内边距 | 控件高 | 行高变化 | 来源 |
| ------------ | ------ | ---------- | ------ | -------- | ---- |
| antdv        | large  | 16         | 32     | 55 → 55  | 实测 |
| antdv        | middle | 12         | 32     | 47 → 47  | 实测 |
| antdv        | small  | 8          | 32     | 39 → 39  | 实测 |
| antdv        | small  | 8          | 40     | 39 → 45  | 实测 |
| antdv        | large  | 16         | 76     | 55 → 81  | 实测 |
| element-plus | large  | 12         | 32     | 不变     | 推算 |
| element-plus | middle | 8          | 32     | 不变     | 推算 |
| element-plus | small  | 4          | 32     | 32 → 37  | 推算 |

Element Plus 的 small 尺寸内边距只有 4px，放不下 32px 的控件。已确认的处理：这一档配合小号控件使用（`fieldProps: { size: 'small' }`，24px），`inset` 不为它单独调小，写进文档。

## 4. API 设计

### 4.1 `useTableEditable` 选项

```ts
// packages/table/src/types/editable.ts
export type TableEditLayout = 'stable' | 'flow'
export type TableEditErrorPlacement = 'inline' | 'tooltip'

export interface UseTableEditableOptions<TRecord extends object> {
  // …现有字段
  /**
   * 'stable'（默认）：控件叠在展示内容上，不改变单元格尺寸。
   * 'flow'：控件按自身尺寸参与布局，即改动前的行为。
   */
  layout?: TableEditLayout
  /**
   * 'inline'（默认）：错误文案占一行，会撑高行。
   * 'tooltip'：错误以气泡提示，不撑高行。
   */
  errorPlacement?: TableEditErrorPlacement
}
```

`UseTableEditableReturn` 增加解析后的 `layout` 和 `errorPlacement`，和现有的 `trigger` 是同一种做法。

### 4.2 `VTableEditCell` 属性

增加同名的 `layout`、`errorPlacement` 两个属性。优先级：`VTableEditCell` 属性 > `useTableEditable` 选项 > 默认值。个别列需要不同行为时，在模板里给那一列的 `VTableEditCell` 传属性即可，不加列级配置。

`VTableEditCellEdit` 类型把 `layout`、`errorPlacement` 作为可选项纳入。只提供 `renderEditor` 的旧式桥接对象继续可用。

默认插槽的含义扩大：除了点击模式下的展示内容，它也是占位层的内容。行编辑模式下，展示态如果是自定义渲染（例如标签），把同样的内容放进默认插槽，占位层才和展示态一致；不传时回落到列的默认展示渲染。

### 4.3 `renderEditor` 第三个参数

```ts
renderEditor: (
  context: CustomRenderContext<TRecord>,
  ui?: Partial<Record<TableEditCellUiSlots, string>>,
  options?: {
    layout?: TableEditLayout
    errorPlacement?: TableEditErrorPlacement
    /** 自定义占位层内容；入参是原始记录对应的单元格 */
    sizer?: (cell: TableBodyCellSlotProps<TRecord>) => VNodeChild
  },
) => VNodeChild
```

新增的是可选参数，现有的两参数调用不受影响。

### 4.4 主题

- 新增 slot `editSizer`，两套预设都要加。`TableEditCellUiSlots` 同步加上 `'editSizer'`。
- 新增 token `--vtg-editor-inset-block: 2px`，控件与行边缘的最小间隙。
- 新增变量 `--vtg-table-cell-padding-block`，表示当前尺寸下单元格的上下内边距，由表格根节点按 `size` 设置。

### 4.5 `VTableEditShell`（第三阶段，与阶段 1、2 同版本发布）

给手写控件的 `useTableEdit` 流程用：

```vue
<VTableEditShell
  v-if="edit.isEditing(record.key) && column.key === 'name'"
  :cell="cell"
  :original="edit.getOriginal(record.key)"
>
  <a-input v-model:value="draft.name" />
</VTableEditShell>
```

和之前讨论时的草图相比，这里多了 `original` 属性（已确认接受），原因见 5.3。不传时用 `cell.record`（新增行没有原始记录）。

### 4.6 取舍

- `stable` 下控件宽度等于该列展示态的宽度。`auto` 布局里内容很短的列，控件会比较窄。对策是给列声明 `width` 或 `minWidth`，或者这一列用 `layout: 'flow'`。12.8 追加了窄列下向左右内边距外扩的缓解措施。
- `errorPlacement` 默认保持 `inline`，不改变现有的错误展示。
- 依赖 `contain: inline-size` 和 `:has()`，浏览器基线为 Chrome / Edge 105、Safari 16、Firefox 121，见 6.6。

## 5. 实现要点

### 5.1 上下内边距变量

两套预设的 `variants.size` 目前是空对象。改为在 `root` 上设置变量：

```ts
size: {
  large: { root: '[--vtg-table-cell-padding-block:var(--vtg-table-cell-padding-block-lg)]' },
  middle: { root: '[--vtg-table-cell-padding-block:var(--vtg-table-cell-padding-block-md)]' },
  small: { root: '[--vtg-table-cell-padding-block:var(--vtg-table-cell-padding-block-sm)]' },
},
```

- 变量必须放在 `root` 上，由编辑单元格继承。`TableEditableCell` 和 `VTableEditCell` 调 `useTheme` 时没有 `size`，拿到的是预设的默认尺寸，不知道表格的实际尺寸。
- `root` 同时包住双表和单表两条渲染路径（`Table.tsx` 1751 行和 1819 行附近），已读码确认。
- `packages/theme/src/pagination.ts` 已经在用同样的写法，三种 CSS 模式下都能生成。
- `td` 现有的 `compoundSlots` 内边距不动。
- 变量缺失时，负外边距的 `calc()` 在计算值阶段失效，外边距回落为 0，行为退回现状，不会更糟。
- 使用方通过 `ui.td` 或 `customCell` 改了内边距时，这个变量不会跟着变。需要他们自己在根节点上覆盖 `--vtg-table-cell-padding-block`，写进文档。
- 变量名 `--vtg-table-cell-padding-block` 目前仓库里没有使用，已搜索确认。

### 5.2 条件样式用 data 属性

`stable` 相关的样式通过 data 属性开启，`flow` 下不输出这些属性，也不渲染占位层，DOM 和现在完全一致。

| 元素         | 属性                            | 条件                              |
| ------------ | ------------------------------- | --------------------------------- |
| 编辑壳根节点 | `data-vtg-edit-layout="stable"` | `layout` 为 `stable`              |
| 控件层       | `data-vtg-edit-layout="stable"` | 同上                              |
| 控件层       | `data-vtg-edit-bleed="true"`    | `stable` 且当前没有内联错误在显示 |

参考类名（两套预设一致，Element Plus 的 `editControl` 保留它现有的错误描边类）。这是原始设计，最终类名见 12.1：

```ts
editCell: 'min-w-0 data-[vtg-edit-layout=stable]:grid data-[vtg-edit-layout=stable]:flex-1',
editSizer: 'col-start-1 row-start-1 min-w-0 invisible pointer-events-none',
editControl:
  'min-w-0 [&>*]:w-full col-start-1 row-start-1 self-center ' +
  'data-[vtg-edit-layout=stable]:[contain:inline-size] ' +
  'data-[vtg-edit-bleed=true]:my-[calc(var(--vtg-editor-inset-block)_-_var(--vtg-table-cell-padding-block))]',
editError: '…现有类… col-start-1 row-start-2 whitespace-normal',
```

说明：

- `col-start-1`、`row-start-1`、`self-center` 在非网格容器里无效，可以无条件写。
- `calc()` 里用下划线表示空格，Tailwind 3 和 4 的输出一致。
- 这些类名都在 `copy-theme-css.mjs` 的候选正则字符集之内。`data-[]` 和 `has-[]` 变体在主题源码里已有先例（`toolbar.ts:16`、`column-settings.ts:49`）。
- 预构建模式下，`[contain:inline-size]` 这类任意属性类不会加 `vtg-` 前缀，这是现有规则。
- 以上类名还没有在三种 CSS 模式下实际生成过，第一阶段要逐一核对产物。

### 5.3 占位层的内容来源

占位层必须渲染**原始记录**，不能用 `cell.text`。`useTableEdit` 的 `records` 会把草稿合并进去，编辑中的行拿到的 `cell.text` 和 `cell.record` 是草稿值，每敲一个字都会变。占位层如果跟着草稿变，`auto` 布局下列宽会随输入抖动。

接线方式：

1. `useTableEditable.renderEditor` 用 `edit.getOriginal(key)` 组出展示用的单元格：`{ text: getField(original, column.dataIndex), record: original, index, column }`。新增行没有原始记录，此时为 `undefined`。
2. 把 `layout`、`errorPlacement`、展示用单元格、`sizer` 传给 `TableEditableCell`。
3. 编辑壳优先调用 `sizer(展示用单元格)`；没有 `sizer` 时用 `resolveCellDisplay` + `renderCellDisplay` 渲染列的默认展示，所需的 `renderers`、`localeName`、`columnEmptyText`、`subThemeSlots` 从表格上下文取。

`getOriginal` 每次调用都会克隆记录。占位层每次渲染每个编辑中的单元格都要取一次，实施时评估是否像 `getDraftRevision` 那样，从 `createTableEdit` 内部暴露一个不克隆的读取函数。

### 5.4 编辑壳放在哪

放在 `TableEditableCell.tsx` 里（或抽成它内部使用的一个 TSX 组件）。`renderEditor` 可以脱离 `VTableEditCell` 直接使用（playground 的 `ProSchemaPage.vue:337`，以及旧式桥接的测试），编辑壳放在 `VTableEditCell` 里会漏掉这些用法。第三阶段的 `VTableEditShell` 复用同一个组件。

### 5.5 点击模式的占位层

`VTableEditCell` 通过 `sizer` 传入一份隐藏的触发器副本，结构和触发按钮一致：

- 用非按钮元素，带 `aria-hidden`，套用 `editTrigger` 的类。
- 包含图标占位。图标约占 20px（6px 间距 + 14px 图标），漏掉它列宽就会差 20px。遵循 `editIcon` 属性和 `icon` 插槽。
- 省略列保留值节点上的 `bodyCellEllipsis` 类，但不套省略提示的 `Tooltip`。
- 默认插槽会用原始记录再调用一次。

`VTableEditCell` 里现有的 `display` 是基于 `props.cell` 的计算属性，需要改成接收单元格参数的函数，供触发器和占位层共用。退出编辑后把焦点还给触发按钮的逻辑不受影响。

### 5.6 最小一行高度

新增行没有原始记录，占位层是空的。一行里如果全是控件，按公式推算行高约 37px（antdv large），比正常的 55px 矮，保存后又变回 55px。

做法：行编辑模式下，在网格的同一个格子里再叠一个零宽占位元素，内容是一个零宽空格，复用 `editSizer` 的类。它的高度是一行文本，宽度为 0，不影响占位层自身的排版。点击模式的占位层是触发器副本，本身就和展示态一致，不加这个元素。

不用 `min-height: 1lh`：`lh` 单位要到 Chrome 109、Firefox 120、Safari 16.4 才支持，比本方案其他部分的基线高。这个做法没有做过原型。

### 5.7 内联错误

错误文案放在网格第二行。有内联错误在显示时去掉控件层的外扩（保留垂直居中），否则错误文案会和控件重叠约 5px。此时行高和现在一样是 89，控件位置下移 5px。

也就是说，`inline` 模式下错误出现时仍然会撑高行。要求错误也不抖动时，用 `errorPlacement: 'tooltip'`。

### 5.8 `errorPlacement: 'tooltip'`

复用 core 的 `Tooltip`，有几处要注意：

- `Tooltip` 在 `title == null` 时直接返回默认插槽，不渲染包裹元素（`packages/core/src/components/Tooltip.tsx`，已读码确认）。如果有错误才传 `title`，包裹层会时有时无，控件被重新挂载，焦点丢失。所以 `title` 始终传非空值（没有错误时传空字符串），用受控的 `open` 决定显示。
- `Tooltip` 的包裹 `span` 会夹在控件层和控件之间，现有的 `[&>*]:w-full` 选中的是这个 `span`，里面的控件未必撑满。包裹层级放在哪，在第二阶段开头先用 playground 定下来。候选：控件层内部包一层并补一条针对孙节点的宽度规则；或者给 core 的 `Tooltip` 增加外部锚点的能力。
- 只在有错误且鼠标悬停或焦点在单元格内时打开。行编辑模式下 `validateAll` 之后可能多格同时出错，常驻显示会互相遮挡。
- 位置用 `top`，颜色可以用 `--vtg-cell-error`。
- 保留一份只对读屏可见的 `role="alert"` 文本（`editError` 在 tooltip 模式下加 `sr-only`）。

## 6. 已知坑与对策

### 6.1 省略列的包裹层会裁掉外扩部分

`TableCell.tsx` 对省略列会把 `bodyCell` 插槽的输出再包一层 `div.bodyCellEllipsis`（`overflow-hidden whitespace-nowrap`）。这层的高度等于编辑壳的高度，控件上下各伸出去的 5px 会被裁掉。`accesshub-web` 用户管理页的邮箱列（`ellipsis: true` + `editor`）会直接遇到。已读码确认，未实测。

对策：

```ts
bodyCellEllipsis: '…现有类… has-[[data-vtg-edit-layout=stable]]:overflow-visible',
```

配套处理：

- 解除裁剪后，占位层里不换行的长文本会溢出单元格，虽然不可见，仍可能撑大滚动容器的可滚动范围。所以省略列的占位层内容要自己带上 `bodyCellEllipsis` 的类，和展示态的包裹保持一致。点击模式的触发器副本已经带了；行编辑模式由编辑壳按列的 `ellipsis` 配置补上。
- `editError` 加 `whitespace-normal`，避免继承不换行。

### 6.2 可复制列的包裹层

`copyable` 列的插槽输出在 `span.cellContent`（`inline-flex max-w-full`）里。编辑壳成了行内弹性项，宽度取自占位层的文本宽度，值为空时控件宽度接近 0。

对策：

```ts
cellContent:
  '…现有类… has-[[data-vtg-edit-layout=stable]]:flex has-[[data-vtg-edit-layout=stable]]:w-full',
```

配合 5.2 里 `editCell` 的 `data-[vtg-edit-layout=stable]:flex-1`。未验证。

### 6.3 占位层类名对固有宽度的影响

原型里的占位层只有 `visibility: hidden`、`pointer-events: none` 和网格定位。正式方案多了 `min-w-0`：`fixed` 布局下，展示内容是一个很长的不可断词时，没有它网格轨道会被撑到比单元格宽，控件溢出单元格。

按规范推断，`min-w-0` 不改变单元格在 `auto` 布局下的固有宽度贡献，但没有验证过。第一阶段要专门测两种情况：

- `auto` 布局、表格总宽受限、列被压缩到接近最小内容宽度时，进入编辑前后列宽是否一致。
- `fixed` 布局、展示内容为超长不可断词时，控件是否留在单元格内。

### 6.4 占位层的默认插槽会多渲染一次

点击模式下默认插槽在编辑态会用原始记录再渲染一次。插槽内容应当是纯展示的：不要在挂载时发请求，不要带固定的 `id`。占位层 `visibility: hidden`，里面的可交互元素不会获得焦点，也不进入无障碍树。写进文档。

### 6.5 其他边界

| 情况                                   | 现象或处理                                                                      |
| -------------------------------------- | ------------------------------------------------------------------------------- |
| 激活但被禁用的单元格                   | `VTableEditCell` 会在控件下方渲染「取消编辑」按钮，仍然撑高行。少见，本次不处理 |
| 控件高于行可容纳的高度（多行文本框等） | 行被撑高，控件距行边缘保持 `inset`。符合公式，属预期                            |
| Element Plus small 尺寸                | 配小号控件（已确认），见 3.3                                                    |
| 树形列（缩进和展开按钮）               | 需回归                                                                          |
| 虚拟滚动                               | 需回归                                                                          |
| 双表模式（`scroll.y`）                 | 布局本来就是 `fixed`，只涉及行高。未测，需回归                                  |
| 断言编辑单元格 DOM 结构的现有测试      | 需要随结构调整更新                                                              |

### 6.6 浏览器基线

数据取自 MDN browser-compat-data（2026-11-27 查询）：

| 特性                   | Chrome / Edge | Firefox | Safari |
| ---------------------- | ------------- | ------- | ------ |
| `contain: inline-size` | 105           | 101     | 16     |
| `:has()`               | 105           | 121     | 15.4   |

- 不支持 `contain: inline-size` 的浏览器：列宽行为退回现状，行高仍然稳定。
- 已确认的基线：Chrome / Edge 105、Safari 16、Firefox 121。
- Firefox 101–120 支持 `contain: inline-size` 但不支持 `:has()`：6.1 和 6.2 的修正不生效，省略列里控件上下会被裁掉约 5px。已确认不兼容这一段，不加 `@supports selector(:has(*))` 守卫，在文档里写明基线。

## 7. 分阶段任务

通用约定：

- 库的命令都在 `D:\project\demo\vtable-guild` 下执行。
- 改了 `packages/theme/css` 之后运行 `pnpm --filter @vtable-guild/vtable-guild copy-css`。`packages/vtable-guild/css` 是构建产物，不入库。
- 界面改动要在 `pnpm playground` 里用 Chrome 实际验证，antdv 预设为主，Element Plus 同样要过。
- jsdom 测不出布局。单元测试只断言结构、属性和类名，布局结论以浏览器测量为准。
- 站点有契约类型检查，公开类型和主题 slot 的改动必须在同一阶段同步站点声明，否则 `pnpm type-check` 失败。已确认的两处：`site/.vitepress/api-meta/contracts.typecheck.ts` 要求 `editable-options` 表的条目与 `UseTableEditableOptions` 的自有字段完全一致；`site/.vitepress/api-meta/theme.ts` 用 `satisfies Record<TableSlots, SlotDef>` 约束 slot 说明。其余契约以实际报错为准。
- 提交信息用 conventional commits，小写，标题不超过 95 个字符。

### 阶段 0：验证页与基线

目的：在库里有一个固定的复现入口，先记下改动前的数字。

- 新增 `playground/src/pages/EditLayoutPage.vue`，在 `playground/src/router.ts` 注册 `/edit-layout`，在 `playground/src/App.vue` 加导航项。CSS 模式切换和预设切换参照 `HeaderAlignmentPage.vue`。
- 场景：
  1. 点击模式，`auto` 布局，含长文本和短文本列
  2. 行编辑模式，`auto` 布局，多行同时编辑
  3. `fixed` 布局（`scroll.x`）
  4. 双表模式（`scroll.y`）
  5. 省略列 + 编辑器
  6. 可复制列 + 编辑器
  7. 校验错误
  8. 空值单元格和新增行
  9. 高控件（多行文本框）
  10. `auto` 布局且表格总宽受限；`fixed` 布局且内容为超长不可断词（对应 6.3）
- 每个场景可切换 large / middle / small。
- 用第 8 节的脚本记录每个场景编辑前后的列宽和行高。

完成标准：页面能复现 2.2 的三种抖动，基线数据记入 `docs/edit-layout-stability-validation.md`（格式参照 `header-content-alignment-validation.md`）。

建议提交：`test(playground): add edit layout stability page`

### 阶段 1：`layout: 'stable'`，默认开启

| 文件                                                                 | 改动                                                                                                                                                                                           |
| -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/theme/css/presets/antdv.css`、`element-plus.css`           | 增加 `--vtg-editor-inset-block: 2px`                                                                                                                                                           |
| `packages/theme/src/presets/antdv/table.ts`、`element-plus/table.ts` | `size` 变体设置内边距变量；新增 `editSizer`；调整 `editCell`、`editControl`、`editError`、`bodyCellEllipsis`、`cellContent`                                                                    |
| `packages/table/src/types/editable.ts`                               | `TableEditLayout`；`layout` 选项和返回值；`editSizer`；`renderEditor` 第三个参数                                                                                                               |
| `packages/table/src/composables/useTableEditable.ts`                 | 解析 `layout`；组出原始记录对应的单元格；向 `TableEditableCell` 透传                                                                                                                           |
| `packages/table/src/components/TableEditableCell.tsx`                | 编辑壳：网格、占位层、零宽占位、data 属性                                                                                                                                                      |
| `packages/table/src/components/VTableEditCell.vue`                   | `layout` 属性；触发器副本作为占位层；`display` 改为函数                                                                                                                                        |
| `packages/table/src/index.ts`、`packages/vtable-guild/src/index.ts`  | 按现有方式导出新类型                                                                                                                                                                           |
| 站点（同阶段）                                                       | `api-meta/theme.ts`、`api-meta/theme-css-vars.ts`、`api-meta/reference-api.ts` 及英文版、`api-meta/composable-api.ts` 及英文版、`type-declarations/features.ts`、`type-declarations/config.ts` |

测试：

- `packages/theme/src/presets/index.test.ts`：两套预设都有 `editSizer`，`size` 变体的 `root` 都设置了内边距变量。
- `TableEditableCell.test.ts`：`stable` 下有占位层和 data 属性；`flow` 下 DOM 与改动前一致；有内联错误时没有 `data-vtg-edit-bleed`；占位层渲染原始值而不是草稿值；新增行有零宽占位。
- `VTableEditCell.test.ts`：属性优先于选项；触发器副本包含图标并遵循 `editIcon`；旧式桥接对象仍可用；退出编辑后焦点回到触发按钮。
- `useTableEditable.test.ts`：`layout` 默认值和返回值。
- `types/editable.typecheck.ts`、`packages/vtable-guild/tests/declarations/consumer.typecheck.ts`：新类型和新参数。
- `VTablePrebuiltCssMode.test.ts`：预构建模式下的类名前缀。
- 核对产物：`css/style.css`、`tailwind3-utilities.css` 和 Tailwind 4 模式下，5.2、6.1、6.2 的选择器都已生成。

完成标准：阶段 0 的场景 1–6、8–10 满足第 8 节的验收标准；`layout: 'flow'` 下各场景的数字和基线一致。

建议提交：`feat(table): keep edit cells layout-stable by default`

### 阶段 2：`errorPlacement`

- 先在 playground 里确定 `Tooltip` 的包裹层级（见 5.8），再动手。
- `types/editable.ts`、`useTableEditable.ts`、`TableEditableCell.tsx`、`VTableEditCell.vue`：选项、属性、透传、悬停和焦点状态、读屏文本。
- 主题：`editError` 在 tooltip 模式下的类；如果包裹层级需要，补控件宽度规则。
- 站点同步选项表和类型声明。
- 测试：`tooltip` 模式下出错不渲染可见的内联错误；错误出现和消失时控件不被重新挂载，焦点保持；`role="alert"` 文本存在。

完成标准：阶段 0 的场景 7 在 `tooltip` 模式下，从出错到修正，行高全程不变，焦点不丢。

建议提交：`feat(table): add tooltip error placement for edit cells`

### 阶段 3：`VTableEditShell`

- 导出编辑壳组件，属性 `cell`、`original`、`layout`、`error`、`errorPlacement`、`ui`；默认插槽放控件，`display` 插槽自定义占位内容。
- 优先用 TSX。只有泛型插槽在 `consumer.typecheck.ts` 里通不过时，才加 SFC 桥接。（实际直接做成了泛型 SFC，见 12.3。）
- 站点：`editing.md` 增加用法，补 API 表和类型声明。
- 测试：组件测试 + 类型测试。

完成标准：playground 里用 `useTableEdit` 手写控件的场景，套上编辑壳后满足第 8 节的验收标准。

建议提交：`feat(table): export edit shell for hand-written editors`

### 阶段 4：文档

- `site/guide/editable-columns.md` 及英文版：布局稳定性说明、`layout` 和 `errorPlacement`、默认插槽作为占位内容、6.4 的注意事项、`stable` 下控件宽度的取舍、内边距变量的覆盖方法、浏览器基线。
- `site/guide/ui-slots-reference.md`、`theme-tokens.md`、`api-reference.md`、`type-reference.md`、`docs/AGENT_API.md`。
- `site/demos/editing/` 的演示和 `editing.test.ts`。
- 浏览器基线和 Element Plus small 配小号控件的要求写进 `editable-columns.md`。
- 本次不写 changeset（已确认）。发布前再补，届时只针对 `@vtable-guild/vtable-guild`，用英文，内容要同时覆盖 `layout`、`errorPlacement` 和 `VTableEditShell`。
- 把最终测量结果和截图补进 `docs/edit-layout-stability-validation.md`。

完成标准：`pnpm lint`、`pnpm type-check`、`pnpm build`、`pnpm test`、`pnpm site:build` 全部通过。阶段 1–3 都完成后才发版，中间不单独发布。

### 阶段 5：应用侧接入与回归

前提：库执行过 `pnpm build`，应用通过 `link:` 拿到新产物。

| 页面                                           | 模式                | 预期                         | 需要改的代码                                                             |
| ---------------------------------------------- | ------------------- | ---------------------------- | ------------------------------------------------------------------------ |
| 列编辑器                                       | 点击，auto          | 列宽不变，行高 55 → 55       | 无                                                                       |
| 字典编辑（`DictionaryEdit.vue`）               | 点击                | 列宽、行高不变               | 无                                                                       |
| 字段转换                                       | 行编辑，auto        | 列宽不变，行高 54 → 54       | 无                                                                       |
| 角色管理                                       | 行编辑，fixed       | 行高 57 → 57                 | 展示态是自定义标签的可编辑列，视情况把标签放进 `VTableEditCell` 默认插槽 |
| 用户管理                                       | 点击，fixed         | 保持不抖；邮箱列控件不被裁剪 | 无                                                                       |
| 行草稿、新增记录、编辑错误、表格取值、弹窗编辑 | 手写 `useTableEdit` | 阶段 3 之前没有变化          | 阶段 3 之后改用 `VTableEditShell`                                        |

在库发布之前，应用侧如果想先缓解，只有给列声明 `width` 或显式设 `tableLayout="fixed"` 这一条路，而且只能解决列宽，解决不了行高。

## 8. 验收标准与验证方法

标准：

1. 进入编辑、输入、退出编辑的全过程中，任何表头单元格的宽度变化不超过 0.5px，任何行的高度不变。
2. 覆盖矩阵：两套预设 × 三种尺寸 × 三种 CSS 模式（prebuilt、Tailwind 3、Tailwind 4）× 三种布局（auto、fixed、双表）。
3. `layout: 'flow'` 的结果与基线一致。
4. `pnpm lint`、`pnpm type-check`、`pnpm build`、`pnpm test` 通过。

例外（预期内会变高，不算失败）：控件高度超出公式允许的范围；`inline` 模式下出现错误文案；Element Plus small 配 32px 控件。

测量脚本，在 Chrome 里编辑前后各执行一次，对比结果：

```js
;() => {
  const table = document.querySelector('table')
  return {
    layout: getComputedStyle(table).tableLayout,
    th: [...table.querySelectorAll('thead th')].map(
      (el) => +el.getBoundingClientRect().width.toFixed(1),
    ),
    rows: [...document.querySelectorAll('tbody tr')].map(
      (el) => +el.getBoundingClientRect().height.toFixed(1),
    ),
  }
}
```

## 9. 风险

| 风险                                      | 影响                                              | 应对                                                        |
| ----------------------------------------- | ------------------------------------------------- | ----------------------------------------------------------- |
| 默认值改为 `stable` 属于可见的行为变化    | `auto` 布局里短内容列的控件变窄                   | 文档写明；`layout: 'flow'` 可整体或逐列退回；发布说明里写明 |
| 原型只在 Chrome + antdv 下验证过          | Element Plus、Firefox、Safari、双表模式可能有偏差 | 阶段 0 的矩阵先覆盖，再进入阶段 1                           |
| 新类名在三种 CSS 模式下的生成没有实际跑过 | 某一模式下样式缺失                                | 阶段 1 核对产物，并加测试                                   |
| 6.1、6.2、6.3 的对策没有验证过            | 省略列、可复制列、受限宽度下出现新问题            | 阶段 0 有对应场景；不成立时该列回落到 `flow`                |
| `Tooltip` 包裹层级未定                    | 阶段 2 可能需要改 core                            | 阶段 2 开头先做技术验证，再定范围                           |

## 10. 不做的事

- 列有 `editor` 时自动把表格切到 `fixed` 布局。它改变的是整张表的展示态布局，而且解决不了行高。
- 在表格层面编辑期间冻结列宽。需要测量和写入内联宽度，和列宽拖拽、列设置、虚拟滚动都有交叉。
- 把表格的 `size` 传给宿主控件。属于控件注册表的另一项能力。
- 全局默认配置（在 `VTableGuildConfigProvider` 上设默认 `layout`）。有需求再加。
- 列级的 `layout` 配置。用 `VTableEditCell` 的属性已经够用。

## 11. 已确认的决定

2026-11-28 确认：

| 事项                    | 决定                                                                                                                             |
| ----------------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| 浏览器基线              | Chrome / Edge 105、Safari 16、Firefox 121。不兼容 Firefox 101–120，不加 `@supports` 守卫                                         |
| `VTableEditShell` 发布  | 和阶段 1、2 放在同一个版本里发布                                                                                                 |
| 命名                    | 按建议：`editSizer`、`--vtg-editor-inset-block`、`--vtg-table-cell-padding-block`、`data-vtg-edit-layout`、`data-vtg-edit-bleed` |
| `VTableEditShell` 属性  | 增加 `original`                                                                                                                  |
| Element Plus small 尺寸 | 配小号控件，`inset` 不单独调小                                                                                                   |
| Changeset               | 本次不写，发布前再补                                                                                                             |

## 12. 实施记录与偏差

2026-11-28 按阶段 0–4 实施，改动都在工作区，没有提交。测量结果见 `docs/edit-layout-stability-validation.md`。

### 12.1 叠放方式：flex 换行 + 负外边距，不是网格

最终结构：

```
td
└─ 编辑壳   flex / flex-wrap / items-center
   ├─ 占位层      basis-full shrink-0 invisible          ← 独占第一行，决定宽高
   ├─ 零宽占位    basis-0，内容是一个零宽空格            ← 保证至少一行文本高
   ├─ 控件层      basis-full shrink-0 margin-inline-start:-100% contain:inline-size
   │              ← 用 -100% 的行首外边距叠回第一行
   └─ 错误文案    basis-full contain:inline-size         ← 第二行，仅 inline 模式可见
```

最终类名（`packages/theme/src/presets/{antdv,element-plus}/table.ts`）：

```ts
editCell:
  'min-w-0 data-[vtg-edit-layout=stable]:flex data-[vtg-edit-layout=stable]:flex-1 ' +
  'data-[vtg-edit-layout=stable]:flex-wrap data-[vtg-edit-layout=stable]:items-center',
editSizer:
  'basis-full shrink-0 min-w-0 invisible pointer-events-none data-[vtg-edit-strut=true]:basis-0',
editControl:
  'min-w-0 [&>*]:w-full [&[data-vtg-edit-error=tooltip]>span>*]:w-full ' +
  'data-[vtg-edit-layout=stable]:basis-full data-[vtg-edit-layout=stable]:shrink-0 ' +
  'data-[vtg-edit-layout=stable]:[margin-inline-start:-100%] ' +
  'data-[vtg-edit-layout=stable]:[contain:inline-size] ' +
  'data-[vtg-edit-bleed=true]:my-[calc(var(--vtg-editor-inset-block)_-_var(--vtg-table-cell-padding-block))]',
```

和原始设计的差别：

- 错误文案也加了 `contain: inline-size`。否则一条长错误会把列撑宽。
- 5.6 的零宽占位元素按设计实现（`data-vtg-edit-strut="true"`），行编辑模式和 `VTableEditShell` 都带。
- `flow` 下不输出任何 `data-vtg-edit-*` 属性，也不渲染占位层，DOM 与改动前一致。

### 12.2 `errorPlacement: 'tooltip'` 的包裹层级

5.8 留下的问题定为：core 的 `Tooltip`（`block`）包在控件层内部，控件层和错误文案都带 `data-vtg-edit-error="tooltip"`，主题补一条针对孙节点的宽度规则 `[&[data-vtg-edit-error=tooltip]>span>*]:w-full`。没有改 core 的 `Tooltip`。

- `title` 始终非空（没有错误时是空字符串），`open` 受控为「有错误且悬停或聚焦在单元格内」。出错前后控件是同一个 DOM 节点，焦点不丢（有测试覆盖）。
- tooltip 模式下有错误时保留控件的上下外扩，行高不变；错误文案加 `sr-only`，仍带 `role="alert"`。
- 这条宽度规则最初写成 `data-[…]:[&>span>*]:w-full`，Tailwind 3 会把属性选择器生成到孙节点上，改成了单个任意变体。

### 12.3 组件拆分

- 新增内部组件 `packages/table/src/components/TableEditFrame.tsx`，承载编辑壳的全部布局（占位层、零宽占位、控件层、tooltip、错误文案）。`TableEditableCell.tsx` 和 `VTableEditShell` 都渲染它。
- `VTableEditShell` 做成了带泛型的 SFC（`VTableEditShell.vue`），没有按「优先 TSX」做。原因是和 `VTableEditCell.vue` 保持同一种写法，泛型属性和插槽的类型在 `consumer.typecheck.ts` 里直接可用。
- `VTableEditShell` 的占位层在传了 `original` 且它不是 `cell.record` 时，按 `original` 重新取字段值渲染。

### 12.4 门禁结果

| 项目                                                            | 结果                       |
| --------------------------------------------------------------- | -------------------------- |
| `pnpm build`（含站点）                                          | 8 / 8 通过                 |
| `pnpm type-check`                                               | 15 / 15 通过               |
| `@vtable-guild/table` 测试                                      | 62 个文件，1057 个用例通过 |
| `@vtable-guild/theme` / `@vtable-guild/vtable-guild` / 站点测试 | 7 / 14 / 175 个用例通过    |
| `pnpm exec eslint packages site/.vitepress playground/src`      | 无告警                     |

仓库里和本次改动无关的既有问题：根目录 `pnpm lint` 会扫到未跟踪的 `.turbo/*.js` 和 `output/video-work/render.mjs` 而失败；根目录 `pnpm test` 在 `@vtable-guild/play` 里因为 Node 26 下 `localStorage` 未定义而失败。

### 12.5 阶段 5：应用侧回归

在 `accesshub-web` 里另起一个 dev server（端口 9537）测量。原来 9527 端口的 dev server 缓存了重新构建之前的库模块，需要重启后才能看到效果。

| 页面                                 | 进入编辑后                                                 |
| ------------------------------------ | ---------------------------------------------------------- |
| 列编辑器（点击编辑：文本/选择/数字） | 列宽 497.4 / 497.4 / 493.2 不变，行高 55 不变              |
| 列编辑器，内联校验错误               | 列宽不变，出错行 55 → 89（`inline` 的预期行为）            |
| 字段转换                             | 列宽、行高不变                                             |
| 字典编辑                             | 列宽、行高不变                                             |
| 角色管理（行编辑）                   | 行高 57 不变；等级列的标签放进了 `VTableEditCell` 默认插槽 |
| 用户管理（点击编辑）                 | 各列宽度、行高 71 不变                                     |
| 行草稿 / 新增行 / 整表校验           | 改用 `VTableEditShell`，列宽、行高不变                     |
| 校验与失败                           | 改用 `VTableEditShell` + tooltip；姓名列不再撑高行         |

「校验与失败」进入编辑时行高仍从 56 变到 72，出错后到 108。这来自操作列自己的内容（保存/取消按钮组和行级错误文案），和编辑控件无关，没有改。

应用侧改动的文件：`src/views/vtable-lab/cases/editing/{RowDraft,AddRecords,EditErrors,TableValues}.vue`、`src/views/system/role/index.vue`。`vue-tsc` 有 12 个既有错误（列上的 `query` 属性、`layout="light"` 等），都不在这次改动的代码里。

### 12.6 遗留

- 没有写 changeset（按第 11 节的决定）。
- Tailwind 4 模式下 InputNumber 控件不撑满列宽（90 / 150px）。改动前就是这样，不属于本次范围。
- 6.5 里「激活但被禁用的单元格」的取消按钮仍会撑高行，未处理。

### 12.7 返修：新增行错位与多行文本

2026-11-28，阶段 0–5 完成后的两处返修。门禁结果已并入 12.4。

**新增行的控件跑出单元格。** 新增行没有原始值，`TableEditFrame` 原来不渲染占位层。控件层靠 `margin-inline-start: -100%` 叠回第一行，前面没有独占一行的占位层时，这个外边距把控件整个向左推出一个单元格的宽度。改为 `stable` 下始终渲染占位层（没有原始值时内容为空），同时强制带零宽占位保证一行高。由此得到一条不变式：**`stable` 下必须有一个 `basis-full` 的占位层**。阶段 5 的应用侧回归只量了列宽和行高，没有看新增行的外观，所以漏掉了这个问题。

**换行显示的文本列。** 单元格文本换行显示时，单行输入框只能看到一行。新增内置控件 `textarea` 和 `fill` 机制：

- 控件渲染器带 `fill: true` 时，控件层输出 `data-vtg-edit-fill="true"`，主题用 `self-stretch` 把它拉到单元格的高度，层内直接子元素和 `textarea` 元素 `height: 100%`。`fill` 同时带零宽占位。
- `textarea` 元素的 `line-height` 继承单元格，上下内边距取 `单元格内边距 − --vtg-editor-inset-block`（antdv 再减 1px 边框）。编辑框的第一行文字和展示态的第一行文字在同一位置。
- 这四条针对 `textarea` 的规则带 `!important`。Tailwind 4 模式下工具类在 `@layer utilities` 里，优先级低于宿主组件库不分层的 `textarea` 样式，不加 important 时 antdv 的文本框保持 32px 高。
- 键盘：回车换行，`Ctrl / ⌘ + Enter` 提交，`Esc` 取消，点击编辑时失焦提交。编辑态默认 `rows: 1`。
- 新增的公开接口：`editor: { valueType: 'textarea' }`、`TableControlRenderer.fill`、`TableControlComponents.TextArea`、`VTableEditShell` 的 `fill` 属性。这四项不在原计划内，是返修时追加的。

已知限制：

- 展示态默认把换行符折叠成空格。要保留换行，在列上用 `customCell` 设置 `white-space: pre-line`。
- `fieldProps` 里设置更大的 `rows` 或 `autoSize` 后，文本框可能高于单元格，进入编辑时行高会变。
- 带 important 的规则使得被拉伸的 `textarea` 上的内联 `height` / `resize` 不生效。
- 输入超出单元格的内容时在框内滚动，保存后行高才重新计算。
- 没有在浏览器里验证的：`textarea` 的校验错误状态（`inline` 和 `tooltip`）、查询表单里的 `textarea`、Firefox 和 Safari。

### 12.8 返修：窄列里的控件与文本框的折行

2026-11-28，12.7 之后的第二次返修。起因是验证页的 `wrap-row`：容器 560px、得分列没有声明宽度，`auto` 布局把它压到 53.6px，进入编辑后数字输入框只有 21.6px 宽，内部输入区宽度为 0，数字看不见。同一张图里第一行的文本框把两行文本折成了三行并出现滚动条。

**原因。** 两件事同源：`stable` 下控件层的宽度等于单元格的内容宽度（列宽减去左右内边距）。

- 窄列：内容宽度 21.6px，antdv 数字输入框自身左右内边距各 11px，放不下任何文字。这是 4.6 里记录的取舍在极端情况下的表现。
- 文本框：控件层比展示文本宽不了，文本框自己还有 11px 的左右内边距，文字区比展示态窄约 22px，折行位置不同。另外控件层靠 `self-stretch` 取得高度时，flex 先按内容高度（`rows: 1`）排一遍，多行文本在这一遍里溢出，Chrome 就此保留滚动条并占掉 15px 宽度，最终高度够用也不撤销。

**改动（只在主题和样式变量里，组件 DOM 和 `data-*` 属性没有变）。**

- 根节点的尺寸变体多输出一个 `--vtg-table-cell-padding-inline`，与 `--vtg-table-cell-padding-block` 并列。
- 非 `fill` 的控件：控件层设 `--vtg-edit-bleed-inline: clamp(0px, (--vtg-editor-min-inline-size − 100%) / 2, 左右内边距 − --vtg-editor-inset-inline)`，子元素用负的左右外边距和 `width: calc(100% + 2 × 外扩量)` 外扩。控件层宽度达到 `--vtg-editor-min-inline-size`（64px）时外扩量为 0，普通宽度的列外观不变。外扩发生在 `contain: inline-size` 的控件层之内，不参与列宽计算。
- `fill` 的控件：控件层改为 `position: absolute`，`inset-inline` 取负的（左右内边距 − `--vtg-editor-inset-inline`），`inset-block` 取 `--vtg-editor-inset-block − 上下内边距`，直接铺到单元格上，不再依赖 flex 拉伸。`editCell` 相应加了 `position: relative`。`textarea` 的左右内边距取 `左右内边距 − --vtg-editor-inset-inline`（antdv 再减 1px 边框），文字区与展示态等宽、起点相同，折行一致。行内错误显示时（没有 `data-vtg-edit-bleed`）控件层回到流内，由子元素外扩；这两条外扩规则对 `fill` 控件带 important，和 `fill` 的其他规则一致。
- element-plus 校验失败的描边从控件层移到它的子元素上，外扩后描边仍然贴着控件。
- 新增的公开样式变量：`--vtg-editor-inset-inline`（2px）、`--vtg-editor-min-inline-size`（64px）、`--vtg-table-cell-padding-inline`。这三项不在原计划内，是这次返修追加的。
- 验证页的 `wrap-row` 给得分列加了 `width: 130`；`wrap` 和 `wrap-row` 的描述列加了一条长度校验（不超过 120 个字），用来观察报错状态。

**限制。**

- 外扩最多用掉左右内边距：antdv large 每侧 14px，middle / small 每侧 6px，element-plus 每侧 10px。列比控件自身的内边距和按钮还窄时仍然显示不全，需要给列声明 `width / minWidth`。antdv middle / small 下只显示两位数字的 `auto` 列宽约 38px，外扩后输入区只有约 10px，就属于这种情况。
- Element Plus 的数字输入框两侧按钮固定占 84px，控件宽度不到约 100px 时数字显示不全。库没有替使用者关掉按钮，窄列需要 `fieldProps: { controls: false }` 或更宽的列。
- Tailwind 4 模式下，宿主组件库的样式不分层时优先级高于库的工具类（安装文档已有说明）。此时数字输入框保持宿主的默认宽度（antdv 90px、Element Plus 150px）；窄列外扩也可能只生效一半：antdv 的样式重置带 `margin: 0`，会压过外扩用的负外边距，下拉框加宽但不左移，实测 middle 尺寸下越过单元格右边缘 3px。`textarea` 相关的规则带 important，不受影响。
- 12.7 里没验证的 `textarea` 校验错误状态这次补测了，结果见验证记录。仍然没有在浏览器里验证的：查询表单里的 `textarea`、Firefox 和 Safari。
