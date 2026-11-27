import type { ComputedRef, MaybeRefOrGetter, VNodeChild } from 'vue'
import type { ColumnType, ColumnsType, CustomRenderContext, Key } from './column'
import type { TableControls, TableControlContext, TableControlValueType } from './controls'
import type { TableDictionaryOption, TableDictionaryBinding } from './dictionary'
import type { UseTableEditOptions, UseTableEditReturn } from './editing'

export type TableEditTrigger = 'manual' | 'click'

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
  /** Compare the full edited row with its baseline, including domain-specific private state. */
  isDraftEqual?: (draft: TRecord, baseline: TRecord) => boolean
  ui?: Partial<Record<TableEditCellUiSlots, string>>
}
export interface UseTableEditableReturn<
  TRecord extends object,
> extends UseTableEditReturn<TRecord> {
  trigger: TableEditTrigger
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
  ) => VNodeChild
}
