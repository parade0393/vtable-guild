# 列级编辑与宿主控件

`useTableEditable` 在 `useTableEdit` 上增加列配置接线。它使用同一份草稿、错误和保存状态，通过 `bodyCell` 渲染注册的宿主控件，基础表格不自动进入编辑模式。

## 注册控件

项目已经安装 Ant Design Vue 时，传入需要的组件：

```ts
import { Input, Select, InputNumber, DatePicker, TimePicker } from 'ant-design-vue'
import { createAntdvTableControls } from '@vtable-guild/vtable-guild'

const controls = createAntdvTableControls({
  Input,
  Select,
  InputNumber,
  DatePicker,
  RangePicker: DatePicker.RangePicker,
  TimePicker,
})
```

Element Plus 使用相同的注册表协议：

```ts
import {
  ElInput,
  ElSelect,
  ElOption,
  ElInputNumber,
  ElDatePicker,
  ElTimePicker,
} from 'element-plus'
import { createElementPlusTableControls } from '@vtable-guild/vtable-guild'

const controls = createElementPlusTableControls({
  Input: ElInput,
  Select: ElSelect,
  Option: ElOption,
  InputNumber: ElInputNumber,
  DatePicker: ElDatePicker,
  TimePicker: ElTimePicker,
})
```

这两个工厂只接收传入的组件，不导入 UI 库。由应用导入宿主组件样式。内置接线类型包括 `text / textarea / select / enum / digit / money / date / dateRange / dateTime / dateTimeRange / time`，查询和编辑可共享同一注册表。

`editor.valueType` 使用可扩展的 [`TableControlValueType`](/guide/type-reference#tablecontrolvaluetype)。完整内置类型表、常用配置、自定义注册以及与展示类型的区别集中说明在 [Schema 查询控件类型](/guide/schema-query#control-value-types)。

日期控件默认使用格式化字符串：date 为 `YYYY-MM-DD`，dateTime 为 `YYYY-MM-DD HH:mm:ss`，time 为 `HH:mm:ss`。范围类型返回两端数组。通过 `fieldProps.valueFormat` 覆盖；显式设为 undefined 可使用宿主原生日期对象。不同 UI 库的日期对象协议由应用转换。

Select 的控件值使用内部编码，更新时恢复字符串、数字和布尔值身份，`false`、`'false'`、`1`、`'1'` 不会混同。单选清除时，宿主返回的空值归一为 `undefined`；多选数组逐项还原，清空后的 `[]` 保留为空数组。宿主若返回非数组空值，则归一为 `undefined`。`labelInValue` 等其他值协议需要自定义 renderer。

## 配置与接入

```ts
import { ref } from 'vue'
import { useTableEditable, VTableEditCell, type TableColumnsType } from '@vtable-guild/vtable-guild'

interface Row {
  id: number
  name: string
  amount: number
  team: number
}
const rows = ref<Row[]>([{ id: 1, name: '明细 A', amount: 2, team: 1 }])
const columns: TableColumnsType<Row> = [
  {
    dataIndex: 'name',
    title: '名称',
    editor: {
      validate: (value) => (typeof value === 'string' && value.trim() ? undefined : '请输入名称'),
    },
  },
  {
    dataIndex: 'amount',
    title: '数量',
    valueType: 'digit',
    editor: {
      valueType: 'digit',
      fieldProps: { min: 1 },
      disabled: ({ draft }) => draft.team === 2,
    },
  },
  {
    dataIndex: 'team',
    title: '团队',
    valueEnum: { 1: '平台', 2: '交易' },
    editor: {
      valueType: 'select',
      options: [
        { value: 1, label: '平台' },
        { value: 2, label: '交易' },
      ],
    },
  },
]
const edit = useTableEditable({
  rowKey: 'id',
  mode: 'multiple',
  columns,
  controls,
  dataSource: rows,
  onChange: (value) => {
    rows.value = value
  },
  onSave: async (value) => value,
})
const { records } = edit
```

```vue
<VTable :columns="columns" :data-source="records" row-key="id">
  <template #bodyCell="cell">
    <VTableEditCell v-if="edit.getCell(cell)" :edit="edit" :cell="cell" />
  </template>
</VTable>
```

模板中的 `VTableEditCell` 会补齐编辑器上下文，并在输入期间保持宿主控件的组件实例。TSX 的 `bodyCell` 插槽接收 `text` 和 `index`，调用 `renderEditor` 时须同时传入 `value` 和 `renderIndex`。沿用上面的 `Row`、`columns`、`edit` 和 `records`，可从组件的 `setup` 返回下面的 `renderTable`。

```tsx
import { VTable, type TableBodyCellSlotProps } from '@vtable-guild/vtable-guild'

const bodyCell = (cell: TableBodyCellSlotProps<Row>) =>
  edit.renderEditor({ ...cell, value: cell.text, renderIndex: cell.index })

const renderTable = () => (
  <VTable<Row> rowKey="id" columns={columns} dataSource={records.value} v-slots={{ bodyCell }} />
)
```

当前单元格没有编辑器时，`renderEditor` 返回 `undefined`，表格继续使用原有的只读展示。模板中的 `v-if="edit.getCell(cell)"` 保留相同的回退行为。业务可在 `bodyCell` 中单独处理操作列，用宿主 UI 库的按钮和确认框调用 `start(record)`、`save(key)` 和 `cancel(key)`。列上配置的 `customRender` 优先于 `bodyCell`。

`editor: false` 或省略 editor 时，单元格保留只读展示。`editor.editable / readonly / disabled` 支持布尔值和按行上下文回调。在上述行编辑模式中，`readonly` 或 `editable: false` 使用只读展示，`disabled` 保留控件并禁止更新。转换与校验仍对所有配置了 editor 的字段执行。

### 点击单元格编辑

沿用上例的 `rows`、`columns` 和 `controls`，将编辑初始化及模板改为下面的写法。

```ts
const edit = useTableEditable<Row>({
  trigger: 'click',
  rowKey: 'id',
  columns,
  controls,
  dataSource: rows,
  onChange: (value) => {
    rows.value = value
  },
})
const { records } = edit
```

```vue
<VTable :columns="columns" :data-source="records" row-key="id">
  <template #bodyCell="cell">
    <VTableEditCell v-if="edit.getCell(cell) || edit.canEditCell(cell)" :edit="edit" :cell="cell" />
  </template>
</VTable>
```

`canEditCell(cell)` 为允许编辑的单元格显示点击入口，`getCell(cell)` 让活动格继续显示控件和校验错误。编辑中若 `editable` 变为假，或 `readonly / disabled` 变为真，控件停止接受输入，并出现“取消编辑”按钮。条件恢复后可继续修正当前草稿。如果清空字段本身触发了限制，可以取消本次编辑，恢复原值后重新输入。

## 布局稳定

进入编辑时，列宽和行高默认保持不变。编辑单元格里保留一份不可见的展示内容，由它决定单元格尺寸，控件叠在上面并撑满列宽。因此 `table-layout: auto` 的表格不会因为出现输入框而重新分配列宽，行也不会被控件撑高。

```ts
const edit = useTableEditable<Row>({
  rowKey: 'id',
  columns,
  controls,
  layout: 'stable', // 默认值；'flow' 让控件按自身尺寸撑开单元格
  errorPlacement: 'tooltip', // 默认 'inline'
})
```

- `layout` 和 `errorPlacement` 也可以作为 `VTableEditCell` 的属性传入，只作用于那一个单元格，优先级高于组合式函数的选项。
- `errorPlacement: 'inline'` 时，错误在控件下方占一行，出错的行会变高，列宽不变。`'tooltip'` 时错误在悬停或聚焦单元格时以气泡提示，行高也不变；错误文本仍以 `role="alert"` 提供给读屏软件。
- 不可见的那份内容按编辑前的记录渲染，输入过程中单元格尺寸不会跟着草稿变化。`VTableEditCell` 的默认插槽同时用于展示和占位，所以自定义展示内容（例如标签）应放进默认插槽，而不是写在 `v-else` 分支里：

```vue
<VTableEditCell v-if="edit.getCell(cell)" :edit="edit" :cell="cell">
  <template #default="{ record }">
    <StatusTag :value="record.status" />
  </template>
</VTableEditCell>
```

使用前需要了解几点：

- 展示内容会多渲染一份。它带有 `aria-hidden`，不可见也不可交互，但其中的组件会照常挂载；展示内容有副作用（请求、埋点）时，用 `renderEditor` 第三个参数的 `sizer` 或默认插槽换成纯展示的内容。
- 控件宽度等于展示内容的宽度，也就是列宽减去单元格的左右内边距。这个宽度不足 `--vtg-editor-min-inline-size`（默认 `64px`）时，控件向左右内边距里外扩，最多扩到距单元格边缘 `--vtg-editor-inset-inline`（默认 `2px`）。列比控件自身的内边距和按钮还窄时，外扩之后内容仍然显示不全，需要给列设置 `width / minWidth`，或对这一格使用 `layout="flow"`。自动布局下只显示一两位数字的列最容易遇到；Element Plus 的数字输入框两侧的加减按钮固定占 84px，窄列里可以用 `fieldProps: { controls: false }` 关掉。
- 控件高度不能超过行高减去上下各 `--vtg-editor-inset-block`（默认 `2px`）。两套预设的默认行高都能放下宿主的默认控件；Element Plus 的 `size="small"` 行高较小，需要同时使用小号控件（`fieldProps: { size: 'small' }`）。需要多行输入时使用内置的 `textarea`，见[多行文本](#多行文本)；其他更高的控件请使用 `layout="flow"`。
- 修改单元格的内边距时，同步覆盖 `--vtg-table-cell-padding-block`（上下）和 `--vtg-table-cell-padding-inline`（左右），控件才能正确地贴近单元格的边缘。
- 依赖 CSS `contain: inline-size`，浏览器要求 Chrome / Edge 105、Safari 16、Firefox 121 及以上。

### 多行文本

单元格里的文本换行显示时，把编辑器设为内置的 `textarea`。编辑框会撑满单元格：展示时有几行，编辑框就有几行高，文字在原来的位置按原来的宽度折行，列宽和行高都不变。

```ts
const columns = [
  {
    dataIndex: 'remark',
    title: '备注',
    width: 240,
    editor: { valueType: 'textarea' },
    // 展示时保留文本里的换行
    customCell: () => ({ style: { whiteSpace: 'pre-line' } }),
  },
]
```

- 回车换行，`Ctrl + Enter`（macOS 为 `⌘ + Enter`）提交，`Esc` 取消。点击编辑时，失焦同样会提交。
- 输入超出单元格的内容时，在编辑框内滚动；保存后行高按新内容重新计算。
- 浏览器展示文本时默认把换行符折叠成空格。要让保存后的换行照原样显示，像上例那样用 `customCell` 给这一列设置 `white-space: pre-line`。
- 编辑时文本框默认 `rows: 1`，空单元格里它和单行输入框一样高。用 `fieldProps` 设置更大的 `rows` 或 `autoSize` 后，文本框可能高于单元格，进入编辑时行高会随之变化。
- Ant Design Vue 默认使用 `Input.TextArea`，Element Plus 使用 `type="textarea"` 的 `ElInput`。要换成别的组件，向控件工厂传 `TextArea`。

自己注册的多行控件加上 `fill: true`，也能撑满单元格：

```ts
const controls = {
  ...createAntdvTableControls({ Input, Select, InputNumber, DatePicker }),
  markdown: Object.assign(
    (field: TableControlContext) => h(MarkdownInput, { ...field.fieldProps }),
    {
      fill: true,
    },
  ),
}
```

`fill` 把控件所在的层铺到整个单元格上，四边各留出编辑器的间隙，层内的直接子元素和 `textarea` 元素会随之填满。其他结构的控件需要自己设置 `height: 100%`。

## 转换、联动与校验

`convertValue(value, context)` 在开始编辑时把源值转为控件值。点击编辑使用函数形式的 `editable`、`readonly` 或 `disabled` 时，入口判断也会读取转换后的字段和整行草稿。已有草稿会直接复用。每次执行 `validateAll()` 时，其余源行会调用 `convertValue` 生成用于校验的临时草稿。`transform(value, context)` 从草稿快照生成提交值，不改写用户正在输入的值。

`dataIndex: ['profile', 'name']` 支持嵌套字段。字符串 `dataIndex` 按完整字段名读取，与只读表格一致。更新在隔离草稿上执行，禁止修改行键。包含可变类实例时，使用 `clone(record)` 定义快照行为。如果类用私有字段保存业务值，可以配置 `isDraftEqual(draft, baseline)`，比较包括联动字段在内的整行数据。返回 `true` 表示已经改回打开时的状态，可以跳过保存。

`onValueChange(value, context)` 可以返回 `Partial<Row>` 联动其他字段，一次输入只更新一次草稿。上下文含 `key / column / name / value / draft / original / isNew`，其中 draft 和 original 是隔离副本。

保存先执行列 `validate`，字段规则通过后执行传入的行级 `validate` 一次，再进行提交转换与 `onSave`。字段校验返回字符串显示在控件下方；行级校验可返回 `{ message, fields }`，fields 使用点分字段路径。接宿主表单时，将表单 validate 放在行级 validate，避免在 onSave 再校验一次。失败保留草稿，`savingKeys / cancellingKeys` 禁用当前行的控件。

点击编辑时，`commitCell(key)` 校验当前列，`save(key)` 校验整行。如果失焦提交仍在校验，同行的 `save(key)` 会补验其余列，通过后才调用 `onSave`。如果单元格的 `onSave` 已经发出，组件会接收业务确认的记录和正式主键。补验失败时，行级调用返回 `undefined`，错误可从 `errors` 读取。

编辑期间替换响应式列配置时，`commitCell(key)` 按列键和字段路径查找最新的校验规则。如果已移除该列、撤销其 `editor`，或将该列改绑到另一个字段，提交会改为取消本次单元格编辑。原本就在编辑的行会恢复到进入该单元格时的草稿。

`getCell(context)` 返回完整控件上下文，支持自定义控件和插槽。注册业务类型只需返回 VNode：

```ts
import { h } from 'vue'
import type { TableControls } from '@vtable-guild/vtable-guild'

const extendedControls: TableControls = {
  ...controls,
  project: (field) =>
    h(ProjectSelect, {
      modelValue: field.value,
      'onUpdate:modelValue': field.onChange,
      disabled: field.disabled,
    }),
}
```

`editor.dictionary` 可接 [远程字典](/guide/dictionary)，自动提供 loading、选项与远程搜索，并保留已选标签。依赖参数在创建字典订阅时定义；清除或保留业务值由业务联动规则决定。显式 `editor.options` 优先于 dictionary 的候选项，包括空数组；未指定 options/dictionary 时，仅从同列 valueEnum 的字符串标签生成选项。数字、布尔文本和 VNode 标签需使用显式 options 或自定义控件。

控件、错误与间距通过 table 的 `editCell / editControl / editError` slots 及 `--vtg-editor-*` 变量配置，兼容两套预设。普通表格只增加列类型声明，不创建编辑器、表单或监听。

外部主表单一次提交、纯校验全部草稿、新增首尾与数量限制见 [明细表单](/guide/detail-form)。

## API

### Column 字段

<!-- @api: columns editable-columns -->

### useTableEditable 配置

`useTableEditable<TRecord>(options)` 继承 `UseTableEditOptions<TRecord>` 中除 `toDraft / toValue` 外的全部选项，包括 `rowKey`、`mode`、`dataSource`、`onChange`、校验及保存回调。完整行级选项见 [useTableEdit API](/guide/editing#api)；值转换使用列的 `editor.convertValue / transform`。新增配置如下。

<!-- @api: reference editable-options -->

### useTableEditable 返回值

返回值包含 [useTableEdit 的全部状态和方法](/guide/editing#api)，例如 `isEditing(key)`、`start(record)`、`save(key)`、`getValues()` 和 `validateAll()`，以及以下单元格编辑 API。

<!-- @api: reference editable-return -->

### TableEditableCellContext

`getCell(context)` 的返回上下文包含以下字段。渲染业务控件时读取 `value / fieldProps / options`，并使用 `onChange` 更新草稿。

<!-- @api: reference editable-cell-context -->

### VTableEditCell Props

模板中传入 `bodyCell` 的完整上下文。行编辑模式使用 `v-if="edit.getCell(cell)"`。点击模式使用 `v-if="edit.getCell(cell) || edit.canEditCell(cell)"` 同时挂载编辑器和点击入口。

<!-- @api: reference edit-cell-props -->

### TableColumnEditor

<!-- @api: reference editable-editor-fields -->

## 主题

使用实例 `ui` 或全局 `theme.table.slots` 调整编辑区域。宿主控件的外观沿用其 UI 库。

### ui slots

<!-- @api: ui editable-columns -->

### 预设默认值

<!-- @api: theme editable-columns -->

### CSS 变量

<!-- @api: css-vars editable-columns -->

## Type Declarations

::: details 查看类型声明

<<< @/.vitepress/type-declarations/features.ts#EditingProtocol

:::
