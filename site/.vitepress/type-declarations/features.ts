/* eslint-disable @typescript-eslint/no-explicit-any */
/** Hand-maintained feature declarations, checked against the public package entry. */
import type {
  Component,
  ComputedRef,
  CSSProperties,
  MaybeRefOrGetter,
  Ref,
  ShallowRef,
  VNodeChild,
  WritableComputedRef,
} from 'vue'
import type {
  Breakpoint,
  CellAdditionalProps,
  ColumnFilterItem,
  ColumnGroupType,
  ColumnSentinel,
  ColumnsType,
  ColumnSorter,
  ColumnTitle,
  ColumnType,
  ColumnValueStatus,
  CustomFilterDropdownSlotProps,
  CustomRenderContext,
  DataIndex,
  GetComponentProps,
  Key,
  QuerySlots,
  RenderedCell,
  RowClassName,
  SortOrder,
  TableBodyCellSlotProps,
  TableDictionaryBinding,
  TableDictionaryOption,
  TableLayout,
  TableSticky,
  TransformCellText,
  TableTooltipConfig,
  TableTreeLoadData,
} from '@vtable-guild/vtable-guild'

// #region SortingColumnFields
/** ColumnType 节选；文档辅助接口，不是包导出。 */
export interface SortingColumnFields<TRecord extends object = Record<string, any>> {
  key?: Key
  sorter?: ColumnSorter<TRecord>
  sortOrder?: SortOrder
  defaultSortOrder?: SortOrder
  sortDirections?: SortOrder[]
  showSorterTooltip?: boolean | TableTooltipConfig
}
// #endregion SortingColumnFields

// #region FilteringColumnFields
/** ColumnType 节选；文档辅助接口，不是包导出。 */
export interface FilteringColumnFields<TRecord extends object = Record<string, any>> {
  key?: Key
  filters?: ColumnFilterItem[] | boolean
  onFilter?: boolean | ((value: string | number | boolean, record: TRecord) => boolean)
  filterMultiple?: boolean
  filteredValue?: (string | number | boolean)[] | null
  defaultFilteredValue?: (string | number | boolean)[]
  customFilterDropdown?: boolean
  filterSearch?: boolean | ((input: string, filter: ColumnFilterItem) => boolean)
  filterMode?: 'menu' | 'tree'
  filterResetToDefaultFilteredValue?: boolean
  filterDropdownOpen?: boolean
  onFilterDropdownOpenChange?: (visible: boolean) => void
  filtered?: boolean
  filterIcon?: (opt: { filtered: boolean }) => VNodeChild
  filterDropdown?: VNodeChild | ((props: CustomFilterDropdownSlotProps<TRecord>) => VNodeChild)
}
// #endregion FilteringColumnFields

// #region ResizableColumnFields
/** ColumnType 节选；文档辅助接口，不是包导出。 */
export interface ResizableColumnFields {
  key?: Key
  width?: number | string
  resizable?: boolean
  minWidth?: number
  maxWidth?: number
}
// #endregion ResizableColumnFields

// #region FixedColumnFields
/** ColumnType 节选；文档辅助接口，不是包导出。 */
export interface FixedColumnFields {
  fixed?: 'left' | 'right' | true
  width?: number | string
}
// #endregion FixedColumnFields

// #region DisplayColumnFields
/** ColumnType 节选；文档辅助接口，不是包导出。 */
export interface DisplayColumnFields {
  key?: Key
  visible?: boolean
  responsive?: Breakpoint[]
}
// #endregion DisplayColumnFields

// #region MergedColumnFields
/** ColumnType 节选；文档辅助接口，不是包导出。 */
export interface MergedColumnFields<TRecord extends object = Record<string, any>> {
  key?: Key
  title?: ColumnTitle<TRecord>
  dataIndex?: DataIndex
  colSpan?: number
  customRender?: (ctx: CustomRenderContext<TRecord>) => VNodeChild | RenderedCell
  customCell?: GetComponentProps<TRecord, TRecord>
  customHeaderCell?: GetComponentProps<ColumnType<TRecord> | ColumnGroupType<TRecord>, TRecord>
}
// #endregion MergedColumnFields

// #region ScrollFields
/** TableProps 节选；文档辅助接口，不是包导出。 */
export interface ScrollFields {
  scroll?: { x?: number | string; y?: number | string; scrollToFirstRowOnChange?: boolean }
  sticky?: boolean | TableSticky
  tableLayout?: TableLayout
}
// #endregion ScrollFields

// #region VirtualizationFields
/** TableProps 节选；文档辅助接口，不是包导出。 */
export interface VirtualizationFields<TRecord extends object = Record<string, any>> {
  rowKey?: string | ((record: TRecord) => Key)
  scroll?: { x?: number | string; y?: number | string; scrollToFirstRowOnChange?: boolean }
  virtual?: boolean
  virtualColumn?: boolean
  rowHeight?: number
}
// #endregion VirtualizationFields

// #region TreeFields
/** TableProps 节选；文档辅助接口，不是包导出。 */
export interface TreeFields<TRecord extends object = Record<string, any>> {
  loadData?: TableTreeLoadData<TRecord>
  isLeaf?: (record: TRecord) => boolean
  onTreeLoadError?: (error: Error, record: TRecord) => void
  childrenColumnName?: string
  rowKey?: string | ((record: TRecord) => Key)
  indentSize?: number
  expandedRowKeys?: Key[]
  defaultExpandedRowKeys?: Key[]
  defaultExpandAllRows?: boolean
  onExpand?: (expanded: boolean, record: TRecord) => void
  onExpandedRowsChange?: (expandedKeys: Key[]) => void
}
// #endregion TreeFields

// #region CustomStructureFields
/** TableProps 节选；文档辅助接口，不是包导出。 */
export interface CustomStructureFields<TRecord extends object = Record<string, any>> {
  rowClassName?: string | RowClassName<TRecord>
  customRow?: GetComponentProps<TRecord>
  customHeaderRow?: (
    columns: Array<ColumnType<TRecord> | ColumnGroupType<TRecord>>,
    index?: number,
  ) => CellAdditionalProps
  transformCellText?: TransformCellText<TRecord>
}
// #endregion CustomStructureFields

// #region TitleFooterFields
/** TableProps 节选；文档辅助接口，不是包导出。 */
export interface TitleFooterFields<TRecord extends object = Record<string, any>> {
  title?: (data: TRecord[]) => VNodeChild
  footer?: (data: TRecord[]) => VNodeChild
}
// #endregion TitleFooterFields

// #region RowDragFields
/** TableProps 节选；文档辅助接口，不是包导出。 */
export interface RowDragFields<TRecord extends object = Record<string, any>> {
  rowDraggable?: boolean
  rowKey?: string | ((record: TRecord) => Key)
  childrenColumnName?: string
}
// #endregion RowDragFields

// #region ColumnOrderFields
/** TableProps 节选；文档辅助接口，不是包导出。 */
export interface ColumnOrderFields {
  columnOrder?: Key[]
}
// #endregion ColumnOrderFields

// #region FieldRendererFields
/** ColumnType / TableProps 节选；枚举与状态继续使用同一份 valueEnum。 */
export interface FieldRendererColumnFields<TRecord extends object = Record<string, any>> {
  valueType?: string
  fieldProps?: TableFieldProps | ((context: CustomRenderContext<TRecord>) => TableFieldProps)
}
export interface FieldRendererTableFields<TRecord extends object = Record<string, any>> {
  renderers?: TableFieldRenderers<TRecord>
}
// #endregion FieldRendererFields

// #region QueryProtocol
export declare function useTableQuery<TValues extends object, TParams extends object = TValues>(
  options: UseTableQueryOptions<TValues, TParams>,
): UseTableQueryReturn<TValues, TParams>

/** A transformed field replaces its original key and may expand into several request fields. */
export type TableQueryFieldTransforms<TValues extends object, TParams extends object> = {
  [K in keyof TValues]?: (
    value: TValues[K],
    values: Readonly<TValues>,
  ) => Partial<TParams> | undefined
}

/** Omit hidden fields from request parameters without changing the form draft or submitted values. */
export interface TableQuerySubmitOptions<TValues extends object> {
  omitFields?: readonly (keyof TValues)[]
}

export interface UseTableQueryOptions<TValues extends object, TParams extends object = TValues> {
  /** A snapshot is taken once. Use ordinary objects, arrays and Date values for form state. */
  defaultValues: TValues
  fieldTransforms?: TableQueryFieldTransforms<TValues, TParams>
  /** Runs after field transforms, once per submit/reset, never on draft edits. */
  transform?: (params: Partial<TParams>, values: Readonly<TValues>) => Partial<TParams>
  onSubmit?: (params: Partial<TParams>, values: Readonly<TValues>) => void | Promise<void>
  /** Defaults to onSubmit. Connect this to request.reset(params) to also clear table state. */
  onReset?: (params: Partial<TParams>, values: Readonly<TValues>) => void | Promise<void>
  /** Optional shared ref for a controlled collapse state. */
  collapsed?: Ref<boolean>
  defaultCollapsed?: boolean
  onCollapse?: (collapsed: boolean) => void
}

export interface UseTableQueryReturn<TValues extends object, TParams extends object = TValues> {
  draft: Ref<TValues>
  /** Last successfully transformed values, published before the callback and retained if it fails. */
  submitted: ComputedRef<Readonly<TValues> | undefined>
  params: ComputedRef<Readonly<Partial<TParams>> | undefined>
  collapsed: Ref<boolean>
  submitting: ComputedRef<boolean>
  error: ShallowRef<Error | null>
  /** Returns false for a transform/callback failure or an obsolete submission. */
  submit: (options?: TableQuerySubmitOptions<TValues>) => Promise<boolean>
  /** Restore draft defaults and submit them through onReset (or onSubmit), once. */
  reset: (options?: TableQuerySubmitOptions<TValues>) => Promise<boolean>
  /** Restore draft defaults without changing submitted state or requesting data. */
  resetFields: () => void
  toggleCollapsed: () => void
}
// #endregion QueryProtocol

// #region TableBuiltinControlValueType
export type TableBuiltinControlValueType =
  | 'text'
  | 'textarea'
  | 'select'
  | 'enum'
  | 'digit'
  | 'money'
  | 'date'
  | 'dateRange'
  | 'dateTime'
  | 'dateTimeRange'
  | 'time'
// #endregion TableBuiltinControlValueType

// #region TableControlValueType
export type TableControlValueType = TableBuiltinControlValueType | (string & Record<never, never>)
// #endregion TableControlValueType

// #region QuerySchemaProtocol
export { VTableQuery } from '@vtable-guild/vtable-guild'

export declare function deriveTableQueryFields<
  TValues extends object,
  TRecord extends object = TValues,
>(
  columns: readonly TableQueryColumn<TRecord, TValues>[],
  overrides?: Partial<Record<keyof TValues & string, false | Partial<TableQueryField<TValues>>>>,
): TableQueryField<TValues>[]

export interface TableQueryFieldContext<TValues extends object> {
  values: Readonly<TValues>
  field: TableQueryField<TValues>
}

/** Query metadata is independent from table visibility, ordering and readonly field formatting. */
export interface TableQueryField<TValues extends object = Record<string, unknown>> {
  name: keyof TValues & string
  label?: VNodeChild
  /** Select a registered host control; missing or unregistered keys fall back to text. */
  valueType?: TableControlValueType
  /** Larger values appear first, independently of table column order. */
  order?: number
  /** QueryFilter grid units; one unit occupies the configured span. Ignored by inline packing. */
  colSize?: number
  /** LightFilter fields collected inside More filters. */
  secondary?: boolean
  hidden?: boolean | ((context: TableQueryFieldContext<TValues>) => boolean)
  disabled?: boolean | ((context: TableQueryFieldContext<TValues>) => boolean)
  readonly?: boolean | ((context: TableQueryFieldContext<TValues>) => boolean)
  /** Props passed to the registered host FormItem in native mode. */
  formItemProps?:
    | Record<string, unknown>
    | ((context: TableQueryFieldContext<TValues>) => Record<string, unknown>)
  fieldProps?:
    | Record<string, unknown>
    | ((context: TableQueryFieldContext<TValues>) => Record<string, unknown>)
  options?: MaybeRefOrGetter<readonly TableDictionaryOption[]>
  dictionary?: TableDictionaryBinding
}

export type TableQueryColumn<TRecord extends object, TValues extends object = TRecord> =
  | (ColumnType<TRecord> & {
      search?: false | (Omit<TableQueryField<TValues>, 'name'> & { name?: keyof TValues & string })
      hideInSearch?: boolean
    })
  | (Omit<ColumnGroupType<TRecord>, 'children'> & {
      children: TableQueryColumn<TRecord, TValues>[]
      search?: false
      hideInSearch?: boolean
    })
  | ColumnSentinel

export interface TableQueryLocale {
  label: string
  submit: string
  reset: string
  expand: string
  collapse: string
  more: string
  confirm: string
  clear: string
  validationFailed: string
}

export interface TableQueryValidationContext<TValues extends object> {
  fields: readonly TableQueryField<TValues>[]
  action: 'submit' | 'reset'
  signal: AbortSignal
}

export interface TableQueryProps<
  TValues extends object = Record<string, unknown>,
  TParams extends object = TValues,
  TRecord extends object = TValues,
> {
  query: UseTableQueryReturn<TValues, TParams>
  /** Use div when an existing host Form wraps this query area, avoiding nested forms. */
  rootTag?: 'form' | 'div'
  /** Explicit fields take precedence over columns. */
  fields?: readonly TableQueryField<TValues>[]
  columns?: readonly TableQueryColumn<TRecord, TValues>[]
  controls: TableControls
  layoutType?: 'QueryFilter' | 'LightFilter'
  /** Defaults to the registered host Form/FormItem, or built-in rendering if unavailable. */
  formMode?: 'native' | 'builtin'
  /** Native QueryFilter defaults to inline packing. Built-in QueryFilter always uses the grid. */
  queryLayout?: 'inline' | 'grid'
  /** Props passed to the registered host Form. VTable owns the model and submit/reset flow. */
  formProps?: Record<string, unknown>
  layout?: 'horizontal' | 'inline' | 'vertical'
  span?: number | Partial<Record<'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl', number>>
  /** Grid layout: maximum controls in the collapsed row, limited by its grid capacity. */
  defaultColsNumber?: number
  /** Grid layout: overrides defaultColsNumber and permits multiple collapsed rows. */
  defaultFormItemsNumber?: number
  defaultCollapsed?: boolean
  collapsed?: boolean
  onCollapse?: (collapsed: boolean) => void
  collapseRender?: boolean | ((collapsed: boolean) => VNodeChild)
  optionRender?:
    | boolean
    | ((context: TableQueryActionSlotProps, buttons: VNodeChild[]) => VNodeChild)
  searchText?: string
  resetText?: string
  labelWidth?: number | 'auto'
  searchGutter?: number | [number, number]
  split?: boolean
  /** Keep hidden fields registered and include their values in submissions. Defaults to true. */
  preserve?: boolean
  showHiddenNum?: boolean
  submitter?: false | TableQuerySubmitter
  submitterColSpanProps?: { span: number; offset?: number; class?: string; style?: CSSProperties }
  /** LightFilter: collect every field in the filter popup. */
  collapse?: boolean
  collapseLabel?: VNodeChild
  footerRender?: false | ((context: TableQueryFooterContext<TValues>) => VNodeChild)
  getPopupContainer?: (anchor: HTMLElement) => HTMLElement | string
  disabled?: boolean
  /** Connect a host form's validate here. false or an exception prevents query submission. */
  validate?: (
    values: Readonly<TValues>,
    context: TableQueryValidationContext<TValues>,
  ) => boolean | void | Promise<boolean | void>
  errors?: Readonly<Partial<Record<keyof TValues & string, string>>>
  locale?: Partial<TableQueryLocale>
  ui?: Partial<Record<QuerySlots, string>>
  class?: string
}

export interface TableQuerySubmitter {
  searchConfig?: { submitText?: string; resetText?: string }
  submitButtonProps?: false | Record<string, unknown>
  resetButtonProps?: false | Record<string, unknown>
  render?: false | ((context: TableQueryActionSlotProps, buttons: VNodeChild[]) => VNodeChild)
}

export interface TableQueryFooterContext<TValues extends object = Record<string, unknown>> {
  values: Readonly<TValues>
  fields: readonly TableQueryField<TValues>[]
  confirm: () => Promise<boolean>
  clear: () => Promise<boolean>
  submitting: boolean
}

export interface TableQueryFieldSlotProps<TValues extends object = Record<string, unknown>> {
  field: TableQueryField<TValues>
  values: Readonly<TValues>
  control: TableControlContext
  layoutType: 'QueryFilter' | 'LightFilter'
}

export interface TableQueryActionSlotProps {
  submit: () => Promise<boolean>
  reset: () => Promise<boolean>
  submitting: boolean
  collapsed: boolean
  toggleCollapsed: () => void
  showCollapseButton: boolean
}

export interface TableQuerySlots<TValues extends object = Record<string, unknown>> {
  field?: (props: TableQueryFieldSlotProps<TValues>) => VNodeChild
  actions?: (props: TableQueryActionSlotProps) => VNodeChild
}

export interface TableQueryInstance {
  submit: () => Promise<boolean>
  reset: () => Promise<boolean>
  /** Cancel pending host validation, retaining form values. */
  cancel: () => void
}

// #region TableControlsProtocol
import { TABLE_QUERY_FORM_ADAPTER } from '@vtable-guild/vtable-guild'

/** Shared by schema query fields and editable cells; host libraries remain optional. */
export interface TableControlContext {
  value: unknown
  onChange: (value: unknown) => void
  onSearch?: (keyword: string) => void
  fieldProps: Record<string, unknown>
  options: readonly TableDictionaryOption[]
  disabled: boolean
  readonly: boolean
  loading: boolean
  error?: string
  id?: string
  name?: string
  mode: 'query' | 'edit'
  /** Present when the renderer is used inside a LightFilter popup. */
  lightFilter?: {
    grouped: boolean
    getPopupContainer: () => HTMLElement
  }
  /** Present when the renderer is mounted for click-triggered cell editing. */
  cellEdit?: TableControlCellEditBridge
}

export type TableControlCellCommitMode = 'blur' | 'change' | 'popup-close'

export type TableControlCellCommitReason = TableControlCellCommitMode | 'explicit'

export interface TableControlCellEditOptions {
  /** Select how cell editing commits for this control; may depend on fieldProps (e.g. single vs multiple Select). */
  commitOn?:
    | TableControlCellCommitMode
    | ((context: TableControlContext) => TableControlCellCommitMode)
  /** Open the host popup automatically when entering cell edit mode. */
  autoOpen?: boolean | ((context: TableControlContext) => boolean)
}

export interface TableControlCellEditBridge {
  /** True for the initial focus of an editor whose control requests an open popup. */
  autoOpen?: boolean
  /** The host has requested a close and may still publish a value as focus leaves. */
  closingPopup?: boolean
  commit: (reason?: TableControlCellCommitReason) => void
  cancel: () => void
  /** Track host popup open state so popup Esc / internal focus transfers do not prematurely commit or cancel. */
  setPopupOpen: (open: boolean) => void
}

export interface TableControlLightFilterOptions {
  /** Selected value summary in the filter trigger. */
  formatValue?: (context: TableControlContext) => VNodeChild
  /** Submit changes immediately for standalone fields. Grouped edits always require confirmation. */
  submitOnChange?: boolean
  /** Defaults to true for standalone fields that submit immediately. */
  closeOnChange?: boolean | ((context: TableControlContext) => boolean)
}

export type TableControlRenderer = ((context: TableControlContext) => VNodeChild) & {
  lightFilter?: TableControlLightFilterOptions
  cellEdit?: TableControlCellEditOptions
  /**
   * Stretch the control over the full height of its cell in the 'stable' edit layout.
   * For multi-line controls: a cell whose text wraps is then edited in a box of the same size.
   */
  fill?: boolean
}

/** Optional form renderer metadata on a controls registry. */
export { TABLE_QUERY_FORM_ADAPTER } from '@vtable-guild/vtable-guild'

export interface TableQueryFormAdapter {
  kind: 'antdv' | 'element-plus'
  Form: Component
  FormItem: Component
  Button?: Component
}

export type TableControls = Readonly<
  Record<string, TableControlRenderer> & { [TABLE_QUERY_FORM_ADAPTER]?: TableQueryFormAdapter }
>

/** Pass components already installed by the host application. No UI library is imported here. */
export interface TableControlComponents {
  Input: Component
  /** Multi-line input. Ant Design Vue defaults to Input.TextArea; Element Plus uses Input with type="textarea". */
  TextArea?: Component
  Select: Component
  InputNumber: Component
  DatePicker: Component
  RangePicker?: Component
  TimePicker?: Component
  /** Element Plus ElOption; unused by the Ant Design Vue adapter. */
  Option?: Component
  /** Provide both Form and FormItem to enable native query form rendering. */
  Form?: Component
  FormItem?: Component
  /** Use the host button for native query form actions. */
  Button?: Component
}
// #endregion TableControlsProtocol
// #endregion QuerySchemaProtocol

// #region EditingProtocol
export {
  VTableEditCell,
  createAntdvTableControls,
  createElementPlusTableControls,
} from '@vtable-guild/vtable-guild'

// #region RowEditingProtocol
export declare function useTableEdit<TRecord extends object>(
  options: UseTableEditOptions<TRecord>,
): UseTableEditReturn<TRecord>

export interface TableEditContext<TRecord extends object> {
  key: Key
  /** Snapshot from start(); undefined for a cached addition until it is saved. */
  original: TRecord | undefined
  isNew: boolean
  signal: AbortSignal
}

export type TableEditDraftContext<TRecord extends object> = Omit<
  TableEditContext<TRecord>,
  'signal'
>

export interface TableEditAddConfig {
  position?: 'top' | 'bottom'
  /** Cache until saved (default), or immediately insert into the controlled source. */
  mode?: 'cache' | 'source'
}

export interface TableEditValidationErrors {
  message?: string
  /** Field names or business-defined nested field paths. */
  fields?: Record<string, string>
}

export interface TableEditError extends TableEditValidationErrors {
  type: 'validation' | 'save' | 'cancel'
  message: string
  cause?: unknown
}

export interface TableEditValidationResult<TRecord extends object> {
  valid: boolean
  /** Submitted snapshots from this validation; absent for failures or obsolete work. */
  values?: TRecord[]
  errors: ReadonlyMap<Key, TableEditError>
  obsolete?: boolean
}

export interface UseTableEditOptions<TRecord extends object> {
  /** A stable key is required; row indexes are intentionally unsupported. */
  rowKey: keyof TRecord | ((record: TRecord) => Key)
  /** Defaults to single. Starting another row in single mode returns false. */
  mode?: 'single' | 'multiple'
  /** Override when records contain mutable class instances. */
  clone?: (record: TRecord) => TRecord
  /** Optional controlled source. Parent updates never replace an open local draft. */
  dataSource?: MaybeRefOrGetter<readonly TRecord[]>
  /** Commit notifications only; draft keystrokes never write back into the source. */
  onChange?: (records: TRecord[]) => void
  /** Convert a record when editing starts and when validateAll() validates a row without a draft. */
  toDraft?: (record: TRecord, context: TableEditDraftContext<TRecord>) => TRecord
  /** Convert an editor snapshot when saving or obtaining submitted values. */
  toValue?: (draft: TRecord, context: TableEditContext<TRecord>) => TRecord
  /** Used by add() when no explicit record is supplied. */
  createRecord?: () => TRecord
  /** Maximum client-held rows, including cached additions. Finite limits round down to an integer. */
  maxRows?: number
  /** Return errors to keep the draft open, or void to continue saving. */
  validate?: (
    draft: TRecord,
    context: TableEditContext<TRecord>,
  ) => TableEditValidationErrors | void | Promise<TableEditValidationErrors | void>
  /**
   * Return a canonical record, true/void to accept the submitted value, or false to keep editing.
   * With dataSource and onChange, return the saved record here and update the source in onChange.
   */
  onSave?: (
    draft: TRecord,
    context: TableEditContext<TRecord>,
  ) => TRecord | void | boolean | Promise<TRecord | void | boolean>
  /** Returning false or rejecting keeps the draft open. Cancellation aborts a pending save first. */
  onCancel?: (
    draft: TRecord,
    context: TableEditContext<TRecord>,
  ) => void | boolean | Promise<void | boolean>
  onError?: (error: TableEditError, key: Key) => void
}

export interface UseTableEditReturn<TRecord extends object> {
  /** Controlled source overlaid with local drafts and positioned cached additions. */
  records: ComputedRef<TRecord[]>
  validating: ComputedRef<boolean>
  editableKeys: ComputedRef<readonly Key[]>
  savingKeys: ComputedRef<ReadonlySet<Key>>
  cancellingKeys: ComputedRef<ReadonlySet<Key>>
  errors: ComputedRef<ReadonlyMap<Key, TableEditError>>
  /** Unsaved cache-mode additions. Source-mode additions are committed through onChange. */
  newRecords: ComputedRef<TRecord[]>
  isEditing: (key: Key) => boolean
  /** Returns an isolated copy. Use setDraft() to apply changes. */
  getDraft: (key: Key) => TRecord | undefined
  /** Source snapshot captured when editing began; undefined for cached additions or missing sessions. */
  getOriginal: (key: Key) => TRecord | undefined
  getDrafts: () => ReadonlyMap<Key, TRecord>
  /** Source records plus converted draft snapshots; never calls onSave or onChange. */
  getValues: () => TRecord[]
  /** Validate all client-held rows, including unmounted virtual rows, without saving. */
  validateAll: () => Promise<TableEditValidationResult<TRecord>>
  /** Abort operations and discard drafts/errors, retaining the current controlled source. */
  reset: () => void
  start: (record: TRecord) => boolean
  add: (record?: TRecord, config?: TableEditAddConfig) => boolean
  setDraft: (key: Key, patch: Partial<TRecord> | ((draft: TRecord) => TRecord)) => boolean
  /** Resolves undefined on validation/save failure, cancellation, or disposal. */
  save: (key: Key) => Promise<TRecord | undefined>
  cancel: (key: Key) => Promise<boolean>
  cancelAll: () => Promise<boolean[]>
}

// #endregion RowEditingProtocol

// #region ColumnEditableProtocol
export declare function useTableEditable<T extends object>(
  options: UseTableEditableOptions<T>,
): UseTableEditableReturn<T>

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

export type TableEditCellUiSlots =
  | 'editCell'
  | 'editSizer'
  | 'editControl'
  | 'editError'
  | 'editTrigger'
  | 'editTriggerValue'
  | 'editTriggerIcon'

export interface TableEditableCellContext<TRecord extends object> extends TableControlContext {
  key: Key
  column: ColumnType<TRecord>
  draft: TRecord
  valueType: TableControlValueType
  /** Present for freshly activated cells so the editor focuses once without stealing focus on remounts. */
  autoFocusToken?: number
  consumeAutoFocus?: (token: number) => boolean
}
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

/** Documentation helper for VTableEditCell props; this interface is not a package export. */
export interface VTableEditCellProps<TRecord extends object = Record<string, unknown>> {
  edit: Pick<UseTableEditableReturn<TRecord>, 'renderEditor'> &
    Partial<
      Pick<
        UseTableEditableReturn<TRecord>,
        'trigger' | 'layout' | 'errorPlacement' | 'getCell' | 'canEditCell' | 'startCell' | 'ui'
      >
    >
  cell: TableBodyCellSlotProps<TRecord>
  emptyText?: string
  editIcon?: boolean
  /** Overrides the layout configured on useTableEditable for this cell. */
  layout?: TableEditLayout
  /** Overrides the error placement configured on useTableEditable for this cell. */
  errorPlacement?: TableEditErrorPlacement
  ui?: Partial<Record<TableEditCellUiSlots, string>>
}

/** Documentation helper for VTableEditShell props; this interface is not a package export. */
export interface VTableEditShellProps<TRecord extends object = Record<string, unknown>> {
  /** The bodyCell slot context of the cell being edited. */
  cell: TableBodyCellSlotProps<TRecord>
  /** The record as it was before editing, e.g. edit.getOriginal(key). Defaults to cell.record. */
  original?: TRecord
  layout?: TableEditLayout
  /** Stretch the control to the height of the cell; for a multi-line control such as a textarea. */
  fill?: boolean
  error?: string
  errorPlacement?: TableEditErrorPlacement
  ui?: Partial<Record<TableEditCellUiSlots, string>>
}
// #endregion ColumnEditableProtocol
// #endregion EditingProtocol

// #region ColumnStateProtocol
export declare function useColumnState<T extends object>(
  source: MaybeRefOrGetter<ColumnsType<T>>,
  options?: UseColumnStateOptions,
): {
  columns: WritableComputedRef<ColumnsType<T>, ColumnsType<T>>
  state: ComputedRef<TableColumnState>
  setState: (value: TableColumnState) => void
  reset: () => void
  restore: () => void
  save: () => void
}

export interface TableColumnStateValue {
  visible?: boolean
  /** Pinning and ordering belong to top-level columns/groups. */
  fixed?: 'left' | 'right' | false
  order?: number
}

/** Keys are the stable column paths returned by this helper's state. */
export type TableColumnState = Record<string, TableColumnStateValue>

export interface UseColumnStateOptions {
  defaultValue?: TableColumnState
  storageKey?: string
  storageType?: 'localStorage' | 'sessionStorage'
  version?: string | number
  /** Optional application storage adapter. Only serializable state is stored. */
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
  onError?: (error: unknown) => void
}
// #endregion ColumnStateProtocol

// #region RendererProtocol
export { createTableRenderers } from '@vtable-guild/vtable-guild'

/** Options shared by the built-in formatters; custom renderers may add their own fields. */
export interface TableFieldProps {
  locale?: string | string[]
  numberFormat?: Intl.NumberFormatOptions
  /** Default date output is YYYY-MM-DD; an explicit options object enables Intl formatting. */
  dateFormat?: Intl.DateTimeFormatOptions
  /** Currency used by money; defaults to CNY. */
  currency?: string
  /** percent/progress input scale. Default 'percent' (25 means 25%); 'ratio' uses 0..1. */
  percentScale?: 'percent' | 'ratio'
  /** Range display separator and missing-endpoint placeholder. Defaults to ' ~ ' and '—'. */
  rangeSeparator?: string
  rangeEmptyText?: string
  /** Show the progress percentage next to its track. Default true. */
  showValue?: boolean
  /** tag and progress reuse the same status tokens as valueEnum. */
  status?: ColumnValueStatus
  [key: string]: unknown
}

export interface TableFieldRenderContext<
  TRecord extends object = Record<string, unknown>,
> extends CustomRenderContext<TRecord> {
  /** The enum label, or the transformed scalar value when no enum matches. */
  displayValue: VNodeChild
  /** Resolved from valueEnum, preserving Map key identity. */
  status?: ColumnValueStatus
  fieldProps: TableFieldProps
  /** Current table locale; a field's locale option takes precedence. */
  locale?: string
}

export interface TableFieldRenderResult {
  children: VNodeChild
  /** Explicit plain text for ellipsis tooltips; VNodes are never stringified. */
  tooltipText?: string
  /** Uses the existing theme status slot. */
  status?: ColumnValueStatus
  /** Render with the theme's tag or progress appearance instead of a status dot. */
  presentation?: 'tag' | 'progress'
  /** A finite percentage in 0..100; rendered through the table's progress theme slots. */
  progress?: { percent: number; showValue: boolean }
}

export type TableFieldRenderer<TRecord extends object = Record<string, unknown>> = (
  context: TableFieldRenderContext<TRecord>,
) => VNodeChild | TableFieldRenderResult

/** A registry is local to a table or application; no process-wide mutable registry is used. */
export type TableFieldRenderers<TRecord extends object = Record<string, unknown>> = Readonly<
  Record<string, TableFieldRenderer<TRecord>>
>
// #endregion RendererProtocol

// #region DictionaryProtocol
export { createTableDictionary, useTableDictionary } from '@vtable-guild/vtable-guild'
export type {
  TableDictionaryOption,
  TableDictionaryBinding,
  TableDictionaryResult,
  TableDictionaryContext,
  TableDictionaryRequest,
  TableDictionary,
  CreateTableDictionaryOptions,
  UseTableDictionaryOptions,
  UseTableDictionaryReturn,
} from '@vtable-guild/vtable-guild'
// #endregion DictionaryProtocol

// #region TreeLoadProtocol
export type { TableTreeLoadContext, TableTreeLoadData } from '@vtable-guild/vtable-guild'
// #endregion TreeLoadProtocol

// #region TableInstanceProtocol
export type { TableInstance, TableScrollToOptions } from '@vtable-guild/vtable-guild'
// #endregion TableInstanceProtocol
