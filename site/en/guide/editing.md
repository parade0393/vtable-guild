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
