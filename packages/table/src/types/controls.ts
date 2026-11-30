import type { Component, VNodeChild } from 'vue'
import type { TableDictionaryOption } from './dictionary'

/** Keys registered by both host control factories; enum aliases select and money uses InputNumber. */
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

/** Suggest built-in control keys while accepting custom keys from the controls registry. */
export type TableControlValueType = TableBuiltinControlValueType | (string & Record<never, never>)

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
  /** True while mounting and focusing a newly activated editor that requests an open popup. */
  autoOpen?: boolean
  /** The host has requested a close and may still publish a value as focus leaves. */
  closingPopup?: boolean
  commit: (reason?: TableControlCellCommitReason) => void
  cancel: () => void
  /** Track host popup open state so popup Esc / internal focus transfers do not prematurely commit or cancel. */
  setPopupOpen: (open: boolean) => void
}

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
export const TABLE_QUERY_FORM_ADAPTER = Symbol('table-query-form-adapter')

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
