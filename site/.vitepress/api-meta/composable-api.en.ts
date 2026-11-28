import type { ReferenceApiTable } from './types'

/** English composable tables with the same IDs and member names as the Chinese tables. */
export const composableApiTablesEn = {
  'composable-index': {
    headers: ['Function', 'Purpose', 'Complete API'],
    rows: [
      [
        '`useTableQuery`',
        'Query drafts, param transforms, submission and reset.',
        '[Query submission](/en/guide/query#api)',
      ],
      [
        '`useTableEdit`',
        'Row drafts, validation, saving, cancellation and controlled details.',
        '[Editing](/en/guide/editing#api)',
      ],
      [
        '`useTableEditable`',
        'Connect column editors to row drafts and host controls.',
        '[Column editors](/en/guide/editable-columns#api)',
      ],
      [
        '`useTableRequest`',
        'Remote requests, pagination, loading and refresh.',
        '[Request management](/en/guide/remote-data#api)',
      ],
      [
        '`useTableDictionary`',
        'Options, search and loading for a shared dictionary.',
        '[Remote dictionaries](/en/guide/dictionary#api)',
      ],
      [
        '`useColumnState`',
        'Restore and save column visibility, pinning and order preferences.',
        '[Column state](/en/guide/column-display#column-state-api)',
      ],
      [
        '`useColumns`',
        'Parse leaf columns and grouped header metadata.',
        '[Low-level column parsing](#use-columns-api)',
      ],
      [
        '`useRowDragSort`',
        'Compose native row drag events and controlled reorder results.',
        '[Low-level row dragging](#use-row-drag-sort-api)',
      ],
      [
        '`useTheme`',
        'Compose theme and instance slot classes for custom components.',
        '[Low-level theming](#use-theme-api)',
      ],
    ],
  },
  'editable-return': {
    headers: ['Method', 'Type', 'Description'],
    rows: [
      ['`trigger`', "`'manual' \\| 'click'`", 'Active editing trigger mode.'],
      ['`layout`', "`'stable' \\| 'flow'`", 'Resolved edit layout.'],
      ['`errorPlacement`', "`'inline' \\| 'tooltip'`", 'Resolved field error placement.'],
      [
        '`activeCells`',
        '`ComputedRef<ReadonlyMap<Key, TableEditableActiveCell>>`',
        'Active cell sessions per row in click-to-edit mode.',
      ],
      [
        '`canEditCell`',
        "`(context: Pick<CustomRenderContext<TRecord>, 'record' \\| 'column'>) => boolean`",
        'Whether a cell can enter click-to-edit mode (evaluates editor, editable, readonly and disabled).',
      ],
      [
        '`startCell`',
        '`(record: TRecord, column: ColumnType<TRecord>) => Promise<boolean>`',
        'Activate editing for a specific cell after committing any competing active cell.',
      ],
      [
        '`commitCell`',
        '`(key: Key, column?: ColumnType<TRecord>) => Promise<boolean>`',
        'Commit an active cell; unchanged row drafts exit cleanly without calling onSave.',
      ],
      [
        '`cancelCell`',
        '`(key: Key, column?: ColumnType<TRecord>) => Promise<boolean>`',
        'Cancel an active cell while preserving borrowed drafts or cached additions.',
      ],
      [
        '`ui`',
        '`Partial<Record<TableEditCellUiSlots, string>> \\| undefined`',
        'Slot class overrides forwarded to edit cells and triggers.',
      ],
      [
        '`getCell`',
        "`(context: Pick<CustomRenderContext<TRecord>, 'record' \\| 'column'>) => TableEditableCellContext<TRecord> \\| undefined`",
        'Read an editor control context. Returns undefined when there is no draft, editor or dataIndex, or editable=false or readonly=true, preserving the readonly display.',
      ],
      [
        '`renderEditor`',
        '`(context: CustomRenderContext<TRecord>, ui?: Partial<Record<TableEditCellUiSlots, string>>, options?: TableEditRenderOptions<TRecord>) => VNodeChild`',
        'Render the registered host editor. The third argument overrides `layout` and `errorPlacement` for one cell and customizes the hidden layer through `sizer`. In a TSX `bodyCell` slot, pass `{ ...cell, value: cell.text, renderIndex: cell.index }`. Returns `undefined` without an editor context so the table can render the read-only cell.',
      ],
    ],
  },
  'editable-cell-context': {
    headers: ['Field', 'Type', 'Description'],
    rows: [
      ['`key`', '`Key`', 'The stable key of the editing row.'],
      ['`column`', '`TableColumnType<TRecord>`', 'The current column definition.'],
      [
        '`draft`',
        '`TRecord`',
        'An isolated row draft copy; apply edits through onChange or setDraft.',
      ],
      [
        '`valueType`',
        '`TableControlValueType`',
        'The control key derived from editor, enum or display type metadata.',
      ],
      ['`value`', '`unknown`', 'The current field draft value.'],
      [
        '`onChange`',
        '`(value: unknown) => void`',
        'Update the field and run editor.onValueChange; disabled controls ignore updates.',
      ],
      [
        '`onSearch`',
        '`((keyword: string) => void) \\| undefined`',
        'Remote search when a dictionary is connected.',
      ],
      ['`fieldProps`', '`Record<string, unknown>`', 'Resolved host control props.'],
      [
        '`options`',
        '`readonly TableDictionaryOption[]`',
        'Explicit options, dictionary candidates or enum-derived options, including known selected labels.',
      ],
      [
        '`disabled`',
        '`boolean`',
        'True when the column is disabled or the row is being saved or cancelled.',
      ],
      [
        '`readonly`',
        '`boolean`',
        'Shared control protocol field; editing contexts returned by getCell use false, while readonly fields retain display rendering.',
      ],
      ['`loading`', '`boolean`', 'Dictionary loading state; false without a dictionary.'],
      [
        '`error`',
        '`string \\| undefined`',
        'Validation error for the current field, or row-level fallback error in cell-trigger mode.',
      ],
      [
        '`id`',
        '`string \\| undefined`',
        'Optional ID in the shared control protocol; current column editor wiring does not populate it.',
      ],
      [
        '`name`',
        '`string \\| undefined`',
        'The field path; array dataIndex values use dot-separated paths.',
      ],
      [
        '`mode`',
        "`'query' \\| 'edit'`",
        'Shared control protocol field; column editing uses edit.',
      ],
      [
        '`lightFilter`',
        '`{ grouped: boolean; getPopupContainer: () => HTMLElement } \\| undefined`',
        'Shared filter popup context; current column editor wiring does not populate it.',
      ],
      [
        '`cellEdit`',
        '`TableControlCellEditBridge \\| undefined`',
        'Commit, cancel and popup-state bridge injected in click-to-edit mode.',
      ],
      [
        '`autoFocusToken`',
        '`number \\| undefined`',
        'Single-shot focus token for freshly activated cells so remounts never steal focus.',
      ],
      [
        '`consumeAutoFocus`',
        '`((token: number) => boolean) \\| undefined`',
        'Consumes the single-shot focus token, returning true only once.',
      ],
    ],
  },
  'edit-cell-props': {
    headers: ['Prop', 'Type', 'Default', 'Description'],
    rows: [
      [
        '`edit`',
        "`Pick<UseTableEditableReturn<TRecord>, 'renderEditor'> & Partial<Pick<UseTableEditableReturn<TRecord>, 'trigger' \\| 'layout' \\| 'errorPlacement' \\| 'getCell' \\| 'canEditCell' \\| 'startCell' \\| 'ui'>>`",
        'Required',
        'The useTableEditable return value, or an object implementing the same renderEditor protocol.',
      ],
      [
        '`cell`',
        '`TableBodyCellSlotProps<TRecord>`',
        'Required',
        'The complete VTable bodyCell slot context. The bridge maps text/index to the editor renderer value/renderIndex.',
      ],
      [
        '`emptyText`',
        '`string`',
        '-',
        'Fallback text for empty cells in click-to-edit trigger display.',
      ],
      ['`editIcon`', '`boolean`', '`true`', 'Whether to display the edit icon on hover or focus.'],
      [
        '`layout`',
        "`'stable' \\| 'flow'`",
        '-',
        'Overrides the `layout` of useTableEditable for this cell.',
      ],
      [
        '`errorPlacement`',
        "`'inline' \\| 'tooltip'`",
        '-',
        'Overrides the `errorPlacement` of useTableEditable for this cell.',
      ],
      [
        '`ui`',
        '`Partial<Record<TableEditCellUiSlots, string>>`',
        '-',
        'Overrides the edit cell or trigger slot classes for this cell.',
      ],
    ],
  },
  'edit-shell-props': {
    headers: ['Prop', 'Type', 'Default', 'Description'],
    rows: [
      [
        '`cell`',
        '`TableBodyCellSlotProps<TRecord>`',
        'Required',
        'The complete VTable bodyCell slot context.',
      ],
      [
        '`original`',
        '`TRecord`',
        '`cell.record`',
        'The record before editing, e.g. `edit.getOriginal(key)`. The hidden layer renders it, so draft changes never resize the cell.',
      ],
      [
        '`layout`',
        "`'stable' \\| 'flow'`",
        "`'stable'`",
        'How the editing cell takes part in layout; same meaning as the `layout` option of useTableEditable.',
      ],
      [
        '`fill`',
        '`boolean`',
        '`false`',
        'Stretch the control to the height of the cell, for a multi-line control such as a textarea. Only applies to the `stable` layout.',
      ],
      ['`error`', '`string`', '-', 'Error message of the current field.'],
      [
        '`errorPlacement`',
        "`'inline' \\| 'tooltip'`",
        "`'inline'`",
        'Where the error is shown; same meaning as the `errorPlacement` option of useTableEditable.',
      ],
      [
        '`ui`',
        '`Partial<Record<TableEditCellUiSlots, string>>`',
        '-',
        'Overrides the edit slot classes for this cell.',
      ],
    ],
  },
  'column-state-parameters': {
    headers: ['Parameter', 'Type', 'Description'],
    rows: [
      [
        '`source`',
        '`MaybeRefOrGetter<TableColumnsType<TRecord>>`',
        'Required source column definitions, as an array, ref or getter.',
      ],
      [
        '`options`',
        '`UseColumnStateOptions`',
        'Optional default preferences and storage configuration, described below.',
      ],
    ],
  },
  'column-state-options': {
    headers: ['Option', 'Type', 'Default', 'Description'],
    rows: [
      [
        '`defaultValue`',
        '`TableColumnState`',
        '`{}`',
        'Default preferences and reset baseline; load saved user preferences with setState or restore.',
      ],
      [
        '`storageKey`',
        '`string`',
        '-',
        'Enable automatic preference storage; no storage is read or written when omitted.',
      ],
      [
        '`storageType`',
        "`'localStorage' \\| 'sessionStorage'`",
        "`'localStorage'`",
        'Browser storage type; a supplied storage adapter takes precedence.',
      ],
      [
        '`version`',
        '`string \\| number`',
        '`1`',
        'Stored version; restore only accepts a strictly equal version.',
      ],
      [
        '`storage`',
        "`Pick<Storage, 'getItem' \\| 'setItem' \\| 'removeItem'>`",
        '-',
        'Optional synchronous storage adapter; use setState and state for asynchronous server preferences.',
      ],
      [
        '`onError`',
        '`(error: unknown) => void`',
        '-',
        'Called for storage access or JSON parsing errors.',
      ],
    ],
  },
  'column-state-return': {
    headers: ['Property or method', 'Type', 'Description'],
    rows: [
      [
        '`columns`',
        '`WritableComputedRef<TableColumnsType<TRecord>>`',
        'Writable column definitions with applied preferences; assigning records only the preferences.',
      ],
      [
        '`state`',
        '`ComputedRef<TableColumnState>`',
        'Applied serializable preferences to save or watch; use setState to update them.',
      ],
      [
        '`setState`',
        '`(value: TableColumnState) => void`',
        'Replace preferences, ignore invalid fields and continue respecting column locks.',
      ],
      [
        '`reset`',
        '`() => void`',
        'Restore the first recorded visibility, pinning, order and defaultValue, then save.',
      ],
      [
        '`restore`',
        '`() => void`',
        'Keeps current preferences if the stored item is missing, reading or parsing fails, or the version differs. A matching version overlays the stored column preferences on `defaultValue`. A missing or `null` state applies only the defaults.',
      ],
      [
        '`save`',
        '`() => void`',
        'Save current state and version under storageKey; preference changes also invoke it automatically.',
      ],
    ],
  },
  'column-state-value': {
    headers: ['Field', 'Type', 'Description'],
    rows: [
      ['`visible`', '`boolean \\| undefined`', 'Visibility of a column or group.'],
      [
        '`fixed`',
        "`'left' \\| 'right' \\| false \\| undefined`",
        'Pinning region of a top-level column or group; false means unpinned.',
      ],
      [
        '`order`',
        '`number \\| undefined`',
        'Order of a top-level column or group within its pinned region, accepting a nonnegative safe integer.',
      ],
    ],
  },
  'columns-parameters': {
    headers: ['Parameter', 'Type', 'Description'],
    rows: [
      [
        '`columns`',
        '`() => TableColumnsType<TRecord>`',
        'Reactive column getter supporting groups; selection and expand column sentinels are excluded from the parsed result.',
      ],
    ],
  },
  'columns-return': {
    headers: ['Property', 'Type', 'Description'],
    rows: [
      [
        '`leafColumns`',
        '`ComputedRef<TableColumnType<TRecord>[]>`',
        'Leaf columns recursively flattened from groups.',
      ],
      [
        '`headerRows`',
        '`ComputedRef<HeaderCellMeta<TRecord>[][]>`',
        'Grouped headers arranged by depth; HeaderCellMeta describes the inferred structure below and needs no separate import.',
      ],
    ],
  },
  'columns-header-meta': {
    headers: ['Field', 'Type', 'Description'],
    rows: [
      [
        '`column`',
        '`TableColumnType<TRecord> \\| TableColumnGroupType<TRecord>`',
        'Column or group represented by the header.',
      ],
      ['`colSpan`', '`number`', 'Number of grid columns occupied by the header.'],
      ['`rowSpan`', '`number`', 'Number of header rows spanned.'],
      ['`colStart`', '`number`', 'Zero-based starting grid column.'],
      ['`colEnd`', '`number`', 'Ending grid column.'],
      ['`depth`', '`number`', 'Zero-based header depth.'],
      ['`isLeaf`', '`boolean`', 'True when the header has no child columns.'],
      [
        '`leafColumns`',
        '`TableColumnType<TRecord>[]`',
        'Leaf columns associated with this header.',
      ],
      [
        '`leafIndex`',
        '`number`',
        'Index in the full leafColumns returned by useColumns, or -1 for a group; distinct from the grid column.',
      ],
    ],
  },
  'row-drag-options': {
    headers: ['Option', 'Type', 'Default', 'Description'],
    rows: [
      ['`enabled`', '`() => boolean`', 'Required', 'Dynamically enable row dragging.'],
      [
        '`getRowKey`',
        '`(record: TRecord, index: number) => Key`',
        'Required',
        'Resolve a stable row key; index is only context for the resolver.',
      ],
      [
        '`dataSource`',
        '`() => TRecord[]`',
        'Required',
        'Return the current controlled data source.',
      ],
      [
        '`childrenColumnName`',
        '`() => string \\| undefined`',
        "`'children'`",
        'Return the child field name for tree data.',
      ],
      [
        '`onDrop`',
        '`(newData: TRecord[], info: RowDragSortInfo) => void`',
        '-',
        'Called when a valid drop changes the order; the application writes newData back.',
      ],
    ],
  },
  'row-drag-return': {
    headers: ['Property or method', 'Type', 'Description'],
    rows: [
      ['`draggingKey`', '`Ref<Key \\| null>`', 'Key of the dragged row, or null while idle.'],
      [
        '`dropTarget`',
        '`Ref<RowDragDropTarget \\| null>`',
        'Drop target with a key and before/after position.',
      ],
      ['`isDragging`', '`ComputedRef<boolean>`', 'Whether a drag is in progress.'],
      [
        '`getBindings`',
        '`(record: TRecord, index: number, userProps?: Record<string, unknown>) => RowDragBindings`',
        'Create tr drag bindings; user handlers run after internal handlers. userProps.draggable=false opts that row out of dragging.',
      ],
    ],
  },
  'row-drag-bindings': {
    headers: ['Field', 'Type', 'Description'],
    rows: [
      ['`draggable`', '`boolean`', 'Native draggable attribute.'],
      ['`onDragstart`', '`(event: DragEvent) => void`', 'Begin a drag and update draggingKey.'],
      ['`onDragover`', '`(event: DragEvent) => void`', 'Update the drop target.'],
      [
        '`onDragleave`',
        '`(event: DragEvent) => void`',
        'Clear target state when leaving a target.',
      ],
      [
        '`onDrop`',
        '`(event: DragEvent) => void`',
        'Compute the reorder result and invoke the configured onDrop.',
      ],
      ['`onDragend`', '`(event: DragEvent) => void`', 'Clear drag state.'],
    ],
  },
  'theme-parameters': {
    headers: ['Parameter', 'Type', 'Description'],
    rows: [
      ['`componentName`', '`string`', 'Component name in the global theme mapping.'],
      ['`defaultTheme`', '`MaybeRef<T>`', 'Default theme object or ref; T extends ThemeConfig.'],
      [
        '`props`',
        '`Record<string, unknown>`',
        'Reactive component props, providing variants, ui and class.',
      ],
      [
        '`options`',
        '`UseThemeOptions \\| undefined`',
        'Optional compatibility class configuration.',
      ],
    ],
  },
  'theme-options': {
    headers: ['Option', 'Type', 'Description'],
    rows: [
      [
        '`compatClasses`',
        '`CompatClassConfig \\| undefined`',
        'Compatibility slots / variants class mapping, used only when global compatClass is enabled.',
      ],
    ],
  },
  'theme-return': {
    headers: ['Property', 'Type', 'Description'],
    rows: [
      [
        '`slots`',
        "`Record<keyof T['slots'] & string, () => string>`",
        'A plain object of stable functions that lazily read the current default theme, global overrides and instance ui. Call slots.root() etc. for classes; root also merges props.class.',
      ],
    ],
  },
} as const satisfies Record<string, ReferenceApiTable>
