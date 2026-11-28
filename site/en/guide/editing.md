# Editing

To reduce per-column control binding code, use [Column editors](/en/guide/editable-columns); for submitting all detail rows at once from a master form, validating virtualized off-screen rows and controlled row addition, see [Detail forms](/en/guide/detail-form). This page focuses on the `useTableEdit` row draft, validation and save protocol.

`useTableEdit` manages row drafts, validation and asynchronous saving by stable row key. It does not generate field controls; connect existing UI controls through `bodyCell`.

This page includes a row editing example and the [complete useTableEdit API](#api).

## Editing state and validation protocol

`useTableEdit` aligns with the [editing protocol of EditableProTable](https://procomponents.ant.design/components/editable-table/): `editableKeys` holds the rows currently being edited; editing ends once a save completes, and the draft is kept when validation or saving fails; the draft is discarded after `onCancel` completes. `add()` corresponds to a cached new row, which disappears when cancelled. The add button and the action column are composed by the application.

This example connects inputs and action buttons through the public methods of `useTableEdit`. `edit.isEditing(key)` accepts a stable row key and checks whether the row still has an editing draft. It remains `true` while a save or cancellation is pending, and when validation, saving or cancellation fails and keeps the draft open.

<Demo src="editing/protocol">

<<< @/demos/editing/protocol.vue

</Demo>

```ts
const edit = useTableEdit<Member>({
  rowKey: 'key',
  mode: 'multiple',
  validate: (draft) =>
    draft.name.trim() ? undefined : { fields: { name: 'Please enter a name' } },
  onSave: async (draft, { key, original, isNew, signal }) => {
    const saved = await api.saveMember(draft, { signal })
    // Find the existing record by key, or insert when isNew; original is the edit-start snapshot.
    updateDataSource(saved, { key, isNew, original })
    return saved // Returning true / void also accepts the draft; returning false keeps editing.
  },
})
```

The `context` for `validate / toValue / onSave / onCancel` contains `key / original / isNew / signal`; `toDraft` has no `signal`. A `cache` addition has `isNew: true` and no `original`, so its save result may use a server-assigned key. A `source` addition is inserted immediately and edited as an existing row; its key cannot change.

While the user is typing, call only `setDraft()`; do not directly modify the source data or the return value of `getDraft()`. Repeated calls for the same row during a save reuse the same Promise and do not call `onSave` again. Cancelling or updating the draft aborts the old task, and a stale success or failure cannot close the new draft; disposing the component scope cleans up all tasks. Asynchronous application callbacks must still pass on and check `signal`, to keep an already cancelled request from writing back to application data.

The editing state lives in the composable, so drafts are not lost when virtual rows are unmounted off-screen. Pagination, refreshing and data replacement do not cancel drafts automatically either; the application needs to call `cancel / cancelAll` explicitly when leaving the page, switching datasets or deleting records.

## Layout of hand-written controls

When you use `useTableEdit` directly and write the controls in `bodyCell` yourself, wrap each control in `VTableEditShell`. Entering edit mode then changes neither column widths nor row heights, the same behavior as [layout stability for column editors](/en/guide/editable-columns#layout-stability).

```vue
<VTable :columns="columns" :data-source="edit.records.value" row-key="id">
  <template #bodyCell="cell">
    <VTableEditShell
      v-if="edit.isEditing(cell.record.id) && cell.column.dataIndex === 'name'"
      :cell="cell"
      :original="edit.getOriginal(cell.record.id)"
      :error="edit.errors.value.get(cell.record.id)?.fields?.name"
      error-placement="tooltip"
    >
      <Input
        :value="edit.getDraft(cell.record.id)?.name"
        @update:value="(name) => edit.setDraft(cell.record.id, { name })"
      />
    </VTableEditShell>
  </template>
</VTable>
```

When the control is a multi-line textarea, add `fill` to `VTableEditShell`: the box is stretched to the height of the cell, which suits columns whose text wraps.

- The default slot holds the control. It is stretched to the column width, so it needs no width of its own.
- The placeholder content follows the column's display rules by default (`valueType`, `valueEnum`, `columnEmptyText`, and so on). If the display state uses `customRender` or other custom content, provide the same content through the `display` slot; it receives the cell context as it was before editing.
- When the table's `dataSource` contains drafts, as `edit.records` does, pass `original` so the placeholder does not change while the user types.
- `error` comes from your code, and `errorPlacement` means the same as in `useTableEditable`.

## Capability boundaries

`useTableEdit` already provides the row-level state, validation and save protocol; the following are still composed by the application:

- Automatic generation of query or edit forms, and dependency linkage between fields.
- Whole-table transactional submission, undo history or a concrete HTTP service.
- Excel-style arrow keys, continuous editing with Tab and cell range selection.

For field dependencies, compose your existing form solution. For a complete spreadsheet-style editing engine, consider a more full-featured option such as vxe-table.

## Virtual scrolling

When a virtual row leaves the viewport, its editor unmounts but the `useTableEdit` draft remains keyed by the stable row key. Editing can continue when the row returns. Call `cancel / cancelAll` when switching datasets or deleting records.

## API

The following lists every option, state and method of `useTableEdit<TRecord>`. `TRecord` is the application row type. For complete examples of controlled details and submitting all rows at once, see [Detail forms](/en/guide/detail-form).

### useTableEdit options

#### Row drafts and saving

Asynchronous validation, saving and cancellation use `context: { key, original, isNew, signal }`; `toDraft` uses `TableEditDraftContext<TRecord>`, which has no `signal`.

<!-- @api: reference editing-options -->

#### Controlled source and additions

`dataSource` and `onChange` connect the parent source records; `createRecord` and `maxRows` configure row additions.

<!-- @api: reference detail-form-options -->

### useTableEdit return value

#### Row state and actions

<!-- @api: reference editing-state -->

#### Detail snapshots and full validation

With `dataSource`, `records` contains source rows and drafts and can be bound to the table; pair it with `onChange` to publish saves. Without `dataSource`, it contains only edit sessions and cached additions. Submit the master form with the snapshot returned by `validateAll()`.

<!-- @api: reference detail-form-return -->

### TableEditAddConfig

The second argument to `add(record, config)` controls position and caching. When `record` is omitted, `createRecord()` supplies it.

<!-- @api: reference editing-add-config -->

### VTableEditShell Props

<!-- @api: reference edit-shell-props -->

### VTable Props

<!-- @api: props editing -->

## Type Declarations

`TRecord` is the application row type. See the [Type reference](/en/guide/type-reference) for complete declarations.

::: details View type declarations

<<< @/.vitepress/type-declarations/features.ts#RowEditingProtocol

<<< @/.vitepress/type-declarations/table.ts#Key

:::

## Related pages

- [Custom rows and slots](/en/guide/api-wiring-and-slots)
- [Virtual scrolling](/en/guide/virtualization)
- [API Reference](/en/guide/api-reference)
