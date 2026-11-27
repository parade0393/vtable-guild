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

这两个工厂只接收传入的组件，不导入 UI 库。由应用导入宿主组件样式。内置接线类型包括 `text / select / enum / digit / money / date / dateRange / dateTime / dateTimeRange / time`，查询和编辑可共享同一注册表。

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

## 转换、联动与校验

`convertValue(value, context)` 在开始编辑时把源值转为控件值。点击编辑使用函数形式的 `editable`、`readonly` 或 `disabled` 时，入口判断也会读取转换后的字段和整行草稿。已有草稿会直接复用。每次执行 `validateAll()` 时，其余源行会调用 `convertValue` 生成用于校验的临时草稿。`transform(value, context)` 从草稿快照生成提交值，不改写用户正在输入的值。

`dataIndex: ['profile', 'name']` 支持嵌套字段。字符串 `dataIndex` 按完整字段名读取，与只读表格一致。更新在隔离草稿上执行，禁止修改行键。包含可变类实例时，使用 `clone(record)` 定义快照行为。如果类用私有字段保存业务值，可以配置 `isDraftEqual(draft, baseline)`，比较包括联动字段在内的整行数据。返回 `true` 表示已经改回打开时的状态，可以跳过保存。

`onValueChange(value, context)` 可以返回 `Partial<Row>` 联动其他字段，一次输入只更新一次草稿。上下文含 `key / column / name / value / draft / original / isNew`，其中 draft 和 original 是隔离副本。

保存先执行列 `validate`，字段规则通过后执行传入的行级 `validate` 一次，再进行提交转换与 `onSave`。字段校验返回字符串显示在控件下方；行级校验可返回 `{ message, fields }`，fields 使用点分字段路径。接宿主表单时，将表单 validate 放在行级 validate，避免在 onSave 再校验一次。失败保留草稿，`savingKeys / cancellingKeys` 禁用当前行的控件。

点击编辑时，`commitCell(key)` 校验当前列，`save(key)` 校验整行。如果失焦提交仍在校验，同行的 `save(key)` 会补验其余列，通过后才调用 `onSave`。如果单元格的 `onSave` 已经发出，组件会接收业务确认的记录和正式主键。补验失败时，行级调用返回 `undefined`，错误可从 `errors` 读取。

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
