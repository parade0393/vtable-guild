import type * as Public from '@vtable-guild/vtable-guild'
import type * as ConfigDocs from '../type-declarations/config'
import type * as Docs from '../type-declarations/features'
import type { referenceApiTables } from './reference-api'
import type { referenceApiTablesEn } from './reference-api.en'
import type { columnFields, rowSelectionFields } from './table'
import type { TableApiKind } from './types'
import type { AllowedComponentProps, ComponentCustomProps, VNodeProps } from 'vue'

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false
type Assert<T extends true> = T

type EntryNames<E, F> = E extends { name: infer N; features: readonly (infer Fs)[] }
  ? F extends Fs
    ? N
    : never
  : never
type NamesFor<TList extends readonly unknown[], F> = EntryNames<TList[number], F>

/**
 * 功能页的 API 表必须覆盖该功能的全部字段：与页面类型声明里的节选接口逐项对应，
 * 漏写或多写任一字段都会让 site type-check 失败。`key` 属于基础字段，不在功能表里重复。
 */
export type ApiMetaContracts = [
  Assert<
    Equal<NamesFor<typeof columnFields, 'sorting'>, Exclude<keyof Docs.SortingColumnFields, 'key'>>
  >,
  Assert<
    Equal<
      NamesFor<typeof columnFields, 'filtering'>,
      Exclude<keyof Docs.FilteringColumnFields, 'key'>
    >
  >,
  Assert<Equal<NamesFor<typeof rowSelectionFields, 'selection'>, keyof Public.RowSelection>>,
]

type ReferenceTables = typeof referenceApiTables
type NameFromCell<T> = T extends `\`${infer Name}\`` ? Name : never
type TableNames<T extends { rows: readonly (readonly string[])[] }> = NameFromCell<
  T['rows'][number][0]
>
type NamesForKind<Kind extends TableApiKind> = TableNames<
  Extract<ReferenceTables[keyof ReferenceTables], { kind: Kind }>
>
type EventName<K> = K extends `on${infer Name}` ? Uncapitalize<Name> : never
/** 泛型组件的事件名：从 props 的 `onXxx` 监听器还原，排除 VNode 生命周期钩子。 */
type ComponentEventName<C> = C extends (props: infer P, ...args: never[]) => unknown
  ? Exclude<EventName<keyof P>, `vnode${string}`>
  : never
type ComponentOwnPropName<C> = C extends (props: infer P, ...args: never[]) => unknown
  ? Exclude<keyof P, keyof VNodeProps | keyof AllowedComponentProps | keyof ComponentCustomProps>
  : never

/** 独立参考页的条目名称与公开类型同步。 */
export type ReferenceApiContracts = [
  Assert<Equal<Docs.TableBuiltinControlValueType, Public.TableBuiltinControlValueType>>,
  Assert<Equal<Docs.TableControlValueType, Public.TableControlValueType>>,
  Assert<
    Equal<TableNames<ReferenceTables['control-value-types']>, Public.TableBuiltinControlValueType>
  >,
  Assert<Equal<NamesForKind<'props'>, keyof Public.TableProps>>,
  Assert<Equal<NamesForKind<'columns'>, keyof Public.ColumnType | 'children'>>,
  Assert<Equal<NamesForKind<'row-selection'>, keyof Public.RowSelection>>,
  Assert<Equal<TableNames<ReferenceTables['expandable']>, keyof Public.Expandable>>,
  Assert<Equal<NamesForKind<'events'>, EventName<keyof Public.VTableEventProps>>>,
  Assert<Equal<NamesForKind<'slots'>, keyof Public.TableSlotsDecl>>,
  Assert<Equal<TableNames<ReferenceTables['schema-query-props']>, keyof Public.TableQueryProps>>,
  Assert<Equal<TableNames<ReferenceTables['schema-query-fields']>, keyof Public.TableQueryField>>,
  Assert<Equal<TableNames<ReferenceTables['schema-query-slots']>, keyof Public.TableQuerySlots>>,
  Assert<
    Equal<
      TableNames<ReferenceTables['editable-options']>,
      Exclude<
        keyof Public.UseTableEditableOptions<object>,
        keyof Public.UseTableEditOptions<object>
      >
    >
  >,
  Assert<
    Equal<
      TableNames<ReferenceTables['editable-editor-fields']>,
      keyof Public.TableColumnEditor<object>
    >
  >,
]

/** 独立组件页的属性、配置项、事件、插槽表与公开类型逐项对应。 */
export type ComponentApiContracts = [
  Assert<Equal<TableNames<ReferenceTables['toolbar-props']>, keyof Public.TableToolbarProps>>,
  Assert<Equal<TableNames<ReferenceTables['toolbar-options']>, keyof Public.TableToolbarOptions>>,
  Assert<
    Equal<
      TableNames<ReferenceTables['toolbar-search-config']>,
      keyof Public.TableToolbarSearchConfig
    >
  >,
  Assert<
    Equal<
      TableNames<ReferenceTables['toolbar-column-settings']>,
      keyof NonNullable<Public.TableToolbarProps['columnSettings']>
    >
  >,
  Assert<
    Equal<
      TableNames<ReferenceTables['toolbar-events']>,
      ComponentEventName<typeof Public.VTableToolbar>
    >
  >,
  Assert<Equal<TableNames<ReferenceTables['toolbar-slots']>, keyof Public.TableToolbarSlots>>,
  Assert<
    Equal<TableNames<ReferenceTables['toolbar-slot-props']>, keyof Public.TableToolbarSlotProps>
  >,
  Assert<
    Equal<
      TableNames<ReferenceTables['column-settings-props']>,
      keyof Public.TableColumnSettingsProps
    >
  >,
  Assert<
    Equal<
      TableNames<ReferenceTables['column-settings-options']>,
      keyof Public.TableColumnSettingsOptions
    >
  >,
  Assert<
    Equal<
      TableNames<ReferenceTables['column-settings-events']>,
      ComponentEventName<typeof Public.VTableColumnSettings>
    >
  >,
  Assert<
    Equal<
      TableNames<ReferenceTables['column-settings-slots']>,
      keyof Public.TableColumnSettingsSlots
    >
  >,
  Assert<
    Equal<
      TableNames<ReferenceTables['selection-alert-props']>,
      keyof Public.TableSelectionAlertProps
    >
  >,
  Assert<
    Equal<
      TableNames<ReferenceTables['selection-alert-events']>,
      ComponentEventName<typeof Public.VTableSelectionAlert>
    >
  >,
  Assert<
    Equal<
      TableNames<ReferenceTables['selection-alert-slots']>,
      keyof Public.TableSelectionAlertSlots
    >
  >,
  Assert<
    Equal<
      TableNames<ReferenceTables['selection-alert-slot-props']>,
      keyof Public.TableSelectionAlertSlotProps
    >
  >,
]

type Names<K extends keyof ReferenceTables> = TableNames<ReferenceTables[K]>
type ObjectForm<T> = Exclude<NonNullable<T>, boolean | string>

/** 配置项子表、组合式函数的选项与返回值表与公开类型逐项对应。 */
export type ProtocolApiContracts = [
  Assert<Equal<Names<'loading-config'>, keyof ObjectForm<Public.TableProps['loading']>>>,
  Assert<Equal<Names<'scroll-config'>, keyof NonNullable<Public.TableProps['scroll']>>>,
  Assert<Equal<Names<'sticky-config'>, keyof Public.TableSticky>>,
  Assert<Equal<Names<'copyable-config'>, keyof ObjectForm<Public.ColumnCopyable>>>,
  Assert<Equal<Names<'tooltip-config'>, keyof Public.TableTooltipConfig>>,
  Assert<Equal<Names<'instance-methods'>, keyof Public.TableInstance>>,
  Assert<Equal<Names<'scroll-to-options'>, keyof Public.TableScrollToOptions>>,
  Assert<Equal<Names<'summary-props'>, keyof ConfigDocs.VTableSummaryProps>>,
  Assert<Equal<Names<'summary-cell-props'>, keyof ConfigDocs.VTableSummaryCellProps>>,
  Assert<Equal<Names<'pagination-config'>, keyof Public.TablePaginationConfig>>,
  Assert<Equal<Names<'pagination-slot-props'>, keyof Public.TablePaginationSlotProps>>,
  Assert<Equal<Names<'query-options'>, keyof Public.UseTableQueryOptions<object>>>,
  Assert<Equal<Names<'query-return'>, keyof Public.UseTableQueryReturn<object>>>,
  Assert<Equal<Names<'schema-query-instance'>, keyof Public.TableQueryInstance>>,
  Assert<
    Equal<
      Names<'schema-query-events'>,
      // Callback props such as onCollapse are already documented as props, not emitted events.
      Exclude<
        ComponentEventName<typeof Public.VTableQuery>,
        EventName<keyof Public.TableQueryProps>
      >
    >
  >,
  Assert<Equal<Names<'editing-add-config'>, keyof Public.TableEditAddConfig>>,
  Assert<
    Equal<
      Names<'editing-options'> | Names<'detail-form-options'>,
      keyof Public.UseTableEditOptions<object>
    >
  >,
  Assert<
    Equal<
      Names<'editing-state'> | Names<'detail-form-return'>,
      keyof Public.UseTableEditReturn<object>
    >
  >,
  Assert<Equal<Names<'request-options'>, keyof Public.UseTableRequestOptions<object>>>,
  Assert<
    Equal<
      Names<'request-return'> | Names<'request-methods'>,
      keyof Public.UseTableRequestReturn<object>
    >
  >,
  Assert<
    Equal<Names<'dictionary-create-options'>, keyof Public.CreateTableDictionaryOptions<object>>
  >,
  Assert<Equal<Names<'dictionary-instance'>, keyof Public.TableDictionary>>,
  Assert<Equal<Names<'dictionary-use-options'>, keyof Public.UseTableDictionaryOptions<object>>>,
  Assert<Equal<Names<'dictionary-return'>, keyof Public.UseTableDictionaryReturn>>,
  Assert<Equal<Names<'dictionary-option'>, keyof Public.TableDictionaryOption>>,
]

/** Each public composable is discoverable; additional methods and contexts stay documented. */
export type ComposableApiContracts = [
  Assert<Equal<Names<'composable-index'>, Extract<keyof typeof Public, `use${string}`>>>,
  Assert<
    Equal<
      Names<'editable-return'>,
      Exclude<keyof Public.UseTableEditableReturn<object>, keyof Public.UseTableEditReturn<object>>
    >
  >,
  Assert<Equal<Names<'editable-cell-context'>, keyof Public.TableEditableCellContext<object>>>,
  Assert<Equal<Names<'edit-cell-props'>, ComponentOwnPropName<typeof Public.VTableEditCell>>>,
  Assert<Equal<Names<'edit-shell-props'>, ComponentOwnPropName<typeof Public.VTableEditShell>>>,
  Assert<Equal<Names<'column-state-options'>, keyof Public.UseColumnStateOptions>>,
  Assert<Equal<Names<'column-state-return'>, keyof ReturnType<typeof Public.useColumnState>>>,
  Assert<Equal<Names<'column-state-value'>, keyof Public.TableColumnStateValue>>,
  Assert<Equal<Names<'columns-return'>, keyof ReturnType<typeof Public.useColumns>>>,
  Assert<
    Equal<
      Names<'columns-header-meta'>,
      keyof ReturnType<typeof Public.useColumns>['headerRows']['value'][number][number]
    >
  >,
  Assert<Equal<Names<'row-drag-options'>, keyof Parameters<typeof Public.useRowDragSort>[0]>>,
  Assert<Equal<Names<'row-drag-return'>, keyof ReturnType<typeof Public.useRowDragSort>>>,
  Assert<Equal<Names<'row-drag-bindings'>, keyof Public.RowDragBindings>>,
  Assert<Equal<Names<'theme-options'>, keyof Public.UseThemeOptions>>,
  Assert<Equal<Names<'theme-return'>, keyof ReturnType<typeof Public.useTheme>>>,
]

type ReferenceTablesEn = typeof referenceApiTablesEn
// 英文表由两个文件展开合并，展开后的属性不再是 readonly；映射时统一去掉修饰符再比较。
type RowNames<T> = {
  -readonly [K in keyof T]: T[K] extends { rows: readonly (readonly string[])[] }
    ? T[K]['rows'][number][0]
    : never
}
type Kinds<T> = { -readonly [K in keyof T]: T[K] extends { kind: infer Kind } ? Kind : undefined }
type ColumnCounts<T> = {
  -readonly [K in keyof T]: T[K] extends { headers: readonly unknown[] }
    ? T[K]['headers']['length']
    : never
}

/** 英文参考表与中文参考表的表 id、每张表的行名、列数和类别一致。 */
export type ReferenceApiEnContracts = [
  Assert<Equal<keyof ReferenceTablesEn, keyof ReferenceTables>>,
  Assert<Equal<RowNames<ReferenceTablesEn>, RowNames<ReferenceTables>>>,
  Assert<Equal<Kinds<ReferenceTablesEn>, Kinds<ReferenceTables>>>,
  Assert<Equal<ColumnCounts<ReferenceTablesEn>, ColumnCounts<ReferenceTables>>>,
]
