import type { ComputedRef, MaybeRefOrGetter, VNodeChild } from 'vue'
import type { ColumnType, ColumnsType, CustomRenderContext, Key } from './column'
import type { TableControls, TableControlContext, TableControlValueType } from './controls'
import type { TableDictionaryOption, TableDictionaryBinding } from './dictionary'
import type { UseTableEditOptions, UseTableEditReturn } from './editing'
import type { TableBodyCellSlotProps } from './table'

export type TableEditTrigger = 'manual' | 'click'

/**
 * - 'stable': the control is stacked over the display content, so entering edit mode
 *   changes neither the column width nor the row height.
 * - 'flow': the control takes part in layout with its own size.
 */
export type TableEditLayout = 'stable' | 'flow'

/**
 * - 'inline': the error takes a line below the control and makes the row taller.
 * - 'tooltip': the error is shown in a tooltip while the cell is hovered or focused.
 */
export type TableEditErrorPlacement = 'inline' | 'tooltip'

export interface TableEditRenderOptions<TRecord extends object> {
  /** Overrides the layout configured on useTableEditable for this cell. */
  layout?: TableEditLayout
  /** Overrides the error placement configured on useTableEditable for this cell. */
  errorPlacement?: TableEditErrorPlacement
  /**
   * Content of the hidden layer that keeps the cell at its display size in 'stable' layout.
   * Receives the cell as it was displayed before editing; defaults to the column's display rendering.
   */
  sizer?: (cell: TableBodyCellSlotProps<TRecord>) => VNodeChild
}

export interface TableEditableActiveCell {
  key: Key
  /** Stable column key (explicit column.key or normalized dataIndex key). */
  columnKey: Key
  /** Normalized field name matching TableEditableFieldContext.name and errors.fields keys. */
  name: string
}

export interface TableEditableFieldContext<TRecord extends object> {
  key: Key
  name: string
  column: ColumnType<TRecord>
  draft: TRecord
  original?: TRecord
  value: unknown
  isNew: boolean
}
export interface TableColumnEditor<TRecord extends object> {
  /** Select a built-in or custom host control; omission uses the column's inferred control. */
  valueType?: TableControlValueType
  editable?: boolean | ((context: TableEditableFieldContext<TRecord>) => boolean)
  readonly?: boolean | ((context: TableEditableFieldContext<TRecord>) => boolean)
  disabled?: boolean | ((context: TableEditableFieldContext<TRecord>) => boolean)
  fieldProps?:
    | Record<string, unknown>
    | ((context: TableEditableFieldContext<TRecord>) => Record<string, unknown>)
  options?: MaybeRefOrGetter<readonly TableDictionaryOption[]>
  dictionary?: TableDictionaryBinding
  /** Convert source values for editing, dynamic entry conditions, and validation of undrafted rows. */
  convertValue?: (value: unknown, context: TableEditableFieldContext<TRecord>) => unknown
  /** Applied to a draft snapshot for saving/getValues, without rewriting the editor value. */
  transform?: (value: unknown, context: TableEditableFieldContext<TRecord>) => unknown
  validate?: (
    value: unknown,
    context: TableEditableFieldContext<TRecord> & { signal: AbortSignal },
  ) => string | void | Promise<string | void>
  /** A linked-field patch after the current field changes. */
  onValueChange?: (
    value: unknown,
    context: TableEditableFieldContext<TRecord>,
  ) => Partial<TRecord> | void
}
export interface TableEditableCellContext<TRecord extends object> extends TableControlContext {
  key: Key
  column: ColumnType<TRecord>
  draft: TRecord
  valueType: TableControlValueType
  /** Present for freshly activated cells so the editor focuses once without stealing focus on remounts. */
  autoFocusToken?: number
  consumeAutoFocus?: (token: number) => boolean
}

export type TableEditCellUiSlots =
  | 'editCell'
  | 'editSizer'
  | 'editControl'
  | 'editError'
  | 'editTrigger'
  | 'editTriggerValue'
  | 'editTriggerIcon'

export interface UseTableEditableOptions<TRecord extends object> extends Omit<
  UseTableEditOptions<TRecord>,
  'toDraft' | 'toValue'
> {
  columns: MaybeRefOrGetter<ColumnsType<TRecord>>
  controls: MaybeRefOrGetter<TableControls>
  /**
   * Editing trigger mode:
   * - 'manual' (default): row-level editing via start() / save() / cancel().
   * - 'click': cell-level hover hint and click-to-edit managed through VTableEditCell.
   */
  trigger?: TableEditTrigger
  /** Show row-level save/cancel/validation message inside the active cell in cell-trigger mode. Defaults to true. */
  showRowError?: boolean
  /**
   * How an editing cell takes part in table layout:
   * - 'stable' (default): keeps the display size of the cell while editing.
   * - 'flow': sizes the cell by its control.
   */
  layout?: TableEditLayout
  /**
   * Where a field error is shown:
   * - 'inline' (default): below the control, which makes the row taller.
   * - 'tooltip': in a tooltip, leaving the row height unchanged.
   */
  errorPlacement?: TableEditErrorPlacement
  /** Compare the full edited row with its baseline, including domain-specific private state. */
  isDraftEqual?: (draft: TRecord, baseline: TRecord) => boolean
  ui?: Partial<Record<TableEditCellUiSlots, string>>
}
export interface UseTableEditableReturn<
  TRecord extends object,
> extends UseTableEditReturn<TRecord> {
  trigger: TableEditTrigger
  /** Resolved edit layout. */
  layout: TableEditLayout
  /** Resolved error placement. */
  errorPlacement: TableEditErrorPlacement
  /** Active cell sessions keyed by row key (empty in 'manual' mode). */
  activeCells: ComputedRef<ReadonlyMap<Key, TableEditableActiveCell>>
  /** Whether a cell can enter click-to-edit mode (checks editor, editable, readonly and disabled). */
  canEditCell: (context: Pick<CustomRenderContext<TRecord>, 'record' | 'column'>) => boolean
  /** Activate a specific cell for editing, committing any competing active cell first. */
  startCell: (record: TRecord, column: ColumnType<TRecord>) => Promise<boolean>
  /** Commit an active cell; unchanged drafts exit cleanly without calling onSave. */
  commitCell: (key: Key, column?: ColumnType<TRecord>) => Promise<boolean>
  /** Cancel an active cell, preserving borrowed drafts or cached additions. */
  cancelCell: (key: Key, column?: ColumnType<TRecord>) => Promise<boolean>
  /** Optional ui overrides configured on useTableEditable. */
  ui?: Partial<Record<TableEditCellUiSlots, string>>
  getCell: (
    context: Pick<CustomRenderContext<TRecord>, 'record' | 'column'>,
  ) => TableEditableCellContext<TRecord> | undefined
  /** Return from bodyCell; undefined retains VTable's normal readonly rendering. */
  renderEditor: (
    context: CustomRenderContext<TRecord>,
    ui?: Partial<Record<TableEditCellUiSlots, string>>,
    options?: TableEditRenderOptions<TRecord>,
  ) => VNodeChild
}
