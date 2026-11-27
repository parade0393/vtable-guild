# Column editors

`useTableEditable` adds column configuration wiring on top of `useTableEdit`. It uses the same draft, error and saving state and renders the registered host controls through `bodyCell`; the base table does not enter editing mode automatically.

## Registering controls

If your project already has Ant Design Vue installed, pass in the components you need:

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

Element Plus uses the same registry protocol:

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

These two factories only receive the components you pass in and do not import the UI library. The application imports the host component styles. The built-in wired types are `text / select / enum / digit / money / date / dateRange / dateTime / dateTimeRange / time`; queries and editing can share the same registry.

`editor.valueType` uses the extensible [`TableControlValueType`](/en/guide/type-reference#tablecontrolvaluetype). See [Schema query control types](/en/guide/schema-query#control-value-types) for the complete built-in type table, common configuration, custom registration and differences from display types.

Date controls use formatted strings by default: `YYYY-MM-DD` for date, `YYYY-MM-DD HH:mm:ss` for dateTime and `HH:mm:ss` for time. Range types return an array of the two ends. Override this through `fieldProps.valueFormat`; set it explicitly to undefined to use the host's native date objects. Converting between the date object protocols of different UI libraries is up to the application.

The control value of Select uses an internal encoding, and the string, number or boolean identity is restored on update, so `false`, `'false'`, `1` and `'1'` are never confused. Clearing a single select normalizes the host's empty value to `undefined`. Multiple-select arrays are decoded item by item, so clearing to `[]` preserves the empty array. If the host instead returns a non-array empty value, it is normalized to `undefined`. Other value protocols such as `labelInValue` need a custom renderer.

## Configuration and wiring

```ts
import { ref } from 'vue'
import { useTableEditable, VTableEditCell, type TableColumnsType } from '@vtable-guild/vtable-guild'

interface Row {
  id: number
  name: string
  amount: number
  team: number
}
const rows = ref<Row[]>([{ id: 1, name: 'Item A', amount: 2, team: 1 }])
const columns: TableColumnsType<Row> = [
  {
    dataIndex: 'name',
    title: 'Name',
    editor: {
      validate: (value) =>
        typeof value === 'string' && value.trim() ? undefined : 'Please enter a name',
    },
  },
  {
    dataIndex: 'amount',
    title: 'Quantity',
    valueType: 'digit',
    editor: {
      valueType: 'digit',
      fieldProps: { min: 1 },
      disabled: ({ draft }) => draft.team === 2,
    },
  },
  {
    dataIndex: 'team',
    title: 'Team',
    valueEnum: { 1: 'Platform', 2: 'Trading' },
    editor: {
      valueType: 'select',
      options: [
        { value: 1, label: 'Platform' },
        { value: 2, label: 'Trading' },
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

In the template, `VTableEditCell` supplies the editor context and keeps the host control mounted while you type. A TSX `bodyCell` slot receives `text` and `index`. Pass those values as `value` and `renderIndex` as well when calling `renderEditor`. With `Row`, `columns`, `edit` and `records` from the example above, return the following `renderTable` function from the component's `setup`.

```tsx
import { VTable, type TableBodyCellSlotProps } from '@vtable-guild/vtable-guild'

const bodyCell = (cell: TableBodyCellSlotProps<Row>) =>
  edit.renderEditor({ ...cell, value: cell.text, renderIndex: cell.index })

const renderTable = () => (
  <VTable<Row> rowKey="id" columns={columns} dataSource={records.value} v-slots={{ bodyCell }} />
)
```

When a cell has no editor, `renderEditor` returns `undefined` and the table renders its usual read-only content. The template's `v-if="edit.getCell(cell)"` preserves the same fallback. The application can handle its action column in `bodyCell` and use host buttons and confirmation dialogs to call `start(record)`, `save(key)` and `cancel(key)`. A column's `customRender` takes precedence over `bodyCell`.

A column with `editor: false` or no editor configuration keeps its read-only display. `editor.editable / readonly / disabled` accept booleans and callbacks that receive the row context. In the row editing example above, `readonly` or `editable: false` shows the read-only value, and `disabled` keeps the control and blocks updates. Conversion and validation still run for every field with an editor.

### Click a cell to edit

Reuse `rows`, `columns` and `controls` from the example above. Replace the editing setup and template with the following.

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

`canEditCell(cell)` shows the edit button for eligible cells. `getCell(cell)` keeps the active control and its validation message visible. If `editable` becomes false or `readonly / disabled` becomes true during editing, the control blocks further input and shows a **Cancel editing** button. If the condition allows editing again, you can correct the current draft. If clearing the field itself triggered the restriction, cancel to restore the previous value and reopen the cell.

## Conversion, linkage and validation

`convertValue(value, context)` converts a source value into a control value when editing starts. In click mode, function-based `editable`, `readonly`, and `disabled` conditions also receive the converted field and row. Open rows reuse their current drafts. Each `validateAll()` run creates temporary drafts for the remaining source rows. `transform(value, context)` produces the submitted value from a draft snapshot and preserves the value the user is typing.

`dataIndex: ['profile', 'name']` supports nested fields. A string `dataIndex` is read as the complete field name, consistent with the read-only table. Updates run on an isolated draft with a stable row key. When records contain mutable class instances, use `clone(record)` to define the snapshot behavior. For classes with private fields, `isDraftEqual(draft, baseline)` can compare the entire row, including linked fields. Return `true` when the draft matches the row as it was when the cell opened.

`onValueChange(value, context)` can return a `Partial<Row>` to update other linked fields; one input updates the draft only once. The context contains `key / column / name / value / draft / original / isNew`, where draft and original are isolated copies.

Saving first runs the column `validate`; once the field rules pass, it runs the row-level `validate` you passed in once, then performs the submission transform and `onSave`. A string returned by field validation is shown below the control; row-level validation can return `{ message, fields }`, where fields uses dot-separated field paths. When wiring a host form, put the form's validate in the row-level validate to avoid validating again in onSave. On failure the draft is kept, and `savingKeys / cancellingKeys` disable the controls of the current row.

In click mode, `commitCell(key)` validates the active column and `save(key)` validates the whole row. If a blur commit is still validating, a concurrent `save(key)` checks the remaining columns before calling `onSave`. If the cell has already called `onSave`, the table accepts the confirmed record and its key. A failed whole-row check returns `undefined` to the row caller and exposes the validation error in `errors`.

`getCell(context)` returns the complete control context and supports custom controls and slots. To register an application type, just return a VNode:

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

`editor.dictionary` can connect to [Remote dictionaries](/en/guide/dictionary), which automatically provides loading, options and remote search and keeps the selected labels. Dependency parameters are defined when the dictionary subscription is created; whether an application value is cleared or kept is decided by the application's linkage rules. An explicit `editor.options` takes precedence over the dictionary's candidates, including an empty array; when neither options nor dictionary is specified, options are generated only from the string labels of the same column's valueEnum. Numeric, boolean-text and VNode labels need explicit options or a custom control.

Controls, errors and spacing are configured through the table's `editCell / editControl / editError` slots and the `--vtg-editor-*` variables, and work with both presets. A regular table only gains the column type declarations; it creates no editors, forms or watchers.

For submitting once from an external master form, validating all drafts without saving, adding rows at the top or bottom and row count limits, see [Detail forms](/en/guide/detail-form).

## API

### Column fields

<!-- @api: columns editable-columns -->

### useTableEditable configuration

`useTableEditable<TRecord>(options)` inherits every `UseTableEditOptions<TRecord>` option except `toDraft / toValue`, including `rowKey`, `mode`, `dataSource`, `onChange`, validation and save callbacks. See [useTableEdit API](/en/guide/editing#api) for all row-level options; use column `editor.convertValue / transform` for value conversion. The additional options are listed below.

<!-- @api: reference editable-options -->

### useTableEditable return value

The return value includes [all useTableEdit state and methods](/en/guide/editing#api), such as `isEditing(key)`, `start(record)`, `save(key)`, `getValues()` and `validateAll()`, plus the cell editing APIs below.

<!-- @api: reference editable-return -->

### TableEditableCellContext

`getCell(context)` returns a control context with the following fields. Custom controls read `value / fieldProps / options` and call `onChange` to update the draft.

<!-- @api: reference editable-cell-context -->

### VTableEditCell Props

Pass the complete `bodyCell` context in templates. Row editing uses `v-if="edit.getCell(cell)"`. Click editing uses `v-if="edit.getCell(cell) || edit.canEditCell(cell)"` to mount both the active editor and the edit buttons.

<!-- @api: reference edit-cell-props -->

### TableColumnEditor

<!-- @api: reference editable-editor-fields -->

## Theming

Use the per-instance `ui` or the global `theme.table.slots` to adjust the editing area. The appearance of host controls follows their UI library.

### ui slots

<!-- @api: ui editable-columns -->

### Preset defaults

<!-- @api: theme editable-columns -->

### CSS variables

<!-- @api: css-vars editable-columns -->

## Type Declarations

::: details View type declarations

<<< @/.vitepress/type-declarations/features.ts#EditingProtocol

:::
