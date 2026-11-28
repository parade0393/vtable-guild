import type {
  ColumnType,
  TableFieldProps,
  TableFieldRenderContext,
  TableFieldRenderResult,
  TableFieldRenderer,
  TableFieldRenderers,
  TableProps,
} from '@vtable-guild/vtable-guild'
import type * as Docs from './features'
import type * as Public from '@vtable-guild/vtable-guild'

type Equal<A, B> =
  (<T>() => T extends A ? 1 : 2) extends <T>() => T extends B ? 1 : 2 ? true : false
type Assert<T extends true> = T

interface Row {
  id: number
  name: string
  children?: Row[]
}

interface QueryValues {
  name: string
  active?: boolean
  range?: [Date, Date]
}

interface QueryParams {
  keyword?: string
  from?: string
  to?: string
}

type PropInputs<T> = { -readonly [K in keyof T]: T[K] }

type SortingKeys =
  | 'key'
  | 'sorter'
  | 'sortOrder'
  | 'defaultSortOrder'
  | 'sortDirections'
  | 'showSorterTooltip'
type FilteringKeys =
  | 'key'
  | 'filters'
  | 'onFilter'
  | 'filterMultiple'
  | 'filteredValue'
  | 'defaultFilteredValue'
  | 'customFilterDropdown'
  | 'filterSearch'
  | 'filterMode'
  | 'filterResetToDefaultFilteredValue'
  | 'filterDropdownOpen'
  | 'onFilterDropdownOpenChange'
  | 'filtered'
  | 'filterIcon'
  | 'filterDropdown'
type ResizableKeys = 'key' | 'width' | 'resizable' | 'minWidth' | 'maxWidth'
type FixedKeys = 'fixed' | 'width'
type DisplayKeys = 'key' | 'visible' | 'responsive'
type MergedKeys =
  | 'key'
  | 'title'
  | 'dataIndex'
  | 'colSpan'
  | 'customRender'
  | 'customCell'
  | 'customHeaderCell'
type ScrollKeys = 'scroll' | 'sticky' | 'tableLayout'
type VirtualizationKeys = 'rowKey' | 'scroll' | 'virtual' | 'virtualColumn' | 'rowHeight'
type TreeKeys =
  | 'loadData'
  | 'isLeaf'
  | 'onTreeLoadError'
  | 'childrenColumnName'
  | 'rowKey'
  | 'indentSize'
  | 'expandedRowKeys'
  | 'defaultExpandedRowKeys'
  | 'defaultExpandAllRows'
  | 'onExpand'
  | 'onExpandedRowsChange'
type CustomStructureKeys = 'rowClassName' | 'customRow' | 'customHeaderRow' | 'transformCellText'
type TitleFooterKeys = 'title' | 'footer'
type RowDragKeys = 'rowDraggable' | 'rowKey' | 'childrenColumnName'
type ColumnOrderKeys = 'columnOrder'
type FieldRendererColumnKeys = 'valueType' | 'fieldProps'

// Compare exact optional fields and signatures against the public interface excerpts,
// both with the default row type and with a concrete business row.
export type FeatureDeclarationContracts = [
  Assert<Equal<Docs.FieldRendererColumnFields, Pick<ColumnType, FieldRendererColumnKeys>>>,
  Assert<
    Equal<Docs.FieldRendererColumnFields<Row>, Pick<ColumnType<Row>, FieldRendererColumnKeys>>
  >,
  Assert<Equal<Docs.FieldRendererTableFields, Pick<TableProps, 'renderers'>>>,
  Assert<Equal<Docs.FieldRendererTableFields<Row>, Pick<TableProps<Row>, 'renderers'>>>,
  Assert<Equal<Docs.TableFieldProps, TableFieldProps>>,
  Assert<Equal<Docs.TableFieldRenderContext, TableFieldRenderContext>>,
  Assert<Equal<Docs.TableFieldRenderContext<Row>, TableFieldRenderContext<Row>>>,
  Assert<Equal<Docs.TableFieldRenderResult, TableFieldRenderResult>>,
  Assert<Equal<Docs.TableFieldRenderer, TableFieldRenderer>>,
  Assert<Equal<Docs.TableFieldRenderer<Row>, TableFieldRenderer<Row>>>,
  Assert<Equal<Docs.TableFieldRenderers, TableFieldRenderers>>,
  Assert<Equal<Docs.TableFieldRenderers<Row>, TableFieldRenderers<Row>>>,
  Assert<Equal<Docs.SortingColumnFields, Pick<ColumnType, SortingKeys>>>,
  Assert<Equal<Docs.SortingColumnFields<Row>, Pick<ColumnType<Row>, SortingKeys>>>,
  Assert<Equal<Docs.FilteringColumnFields, Pick<ColumnType, FilteringKeys>>>,
  Assert<Equal<Docs.FilteringColumnFields<Row>, Pick<ColumnType<Row>, FilteringKeys>>>,
  Assert<Equal<Docs.ResizableColumnFields, Pick<ColumnType, ResizableKeys>>>,
  Assert<Equal<Docs.ResizableColumnFields, Pick<ColumnType<Row>, ResizableKeys>>>,
  Assert<Equal<Docs.FixedColumnFields, Pick<ColumnType, FixedKeys>>>,
  Assert<Equal<Docs.FixedColumnFields, Pick<ColumnType<Row>, FixedKeys>>>,
  Assert<Equal<Docs.DisplayColumnFields, Pick<ColumnType, DisplayKeys>>>,
  Assert<Equal<Docs.DisplayColumnFields, Pick<ColumnType<Row>, DisplayKeys>>>,
  Assert<Equal<Docs.MergedColumnFields, Pick<ColumnType, MergedKeys>>>,
  Assert<Equal<Docs.MergedColumnFields<Row>, Pick<ColumnType<Row>, MergedKeys>>>,
  Assert<Equal<Docs.ScrollFields, Pick<TableProps, ScrollKeys>>>,
  Assert<Equal<Docs.ScrollFields, Pick<TableProps<Row>, ScrollKeys>>>,
  Assert<Equal<Docs.VirtualizationFields, Pick<TableProps, VirtualizationKeys>>>,
  Assert<Equal<Docs.VirtualizationFields<Row>, Pick<TableProps<Row>, VirtualizationKeys>>>,
  Assert<Equal<Docs.TreeFields, Pick<TableProps, TreeKeys>>>,
  Assert<Equal<Docs.TreeFields<Row>, Pick<TableProps<Row>, TreeKeys>>>,
  Assert<Equal<Docs.CustomStructureFields, Pick<TableProps, CustomStructureKeys>>>,
  Assert<Equal<Docs.CustomStructureFields<Row>, Pick<TableProps<Row>, CustomStructureKeys>>>,
  Assert<Equal<Docs.TitleFooterFields, Pick<TableProps, TitleFooterKeys>>>,
  Assert<Equal<Docs.TitleFooterFields<Row>, Pick<TableProps<Row>, TitleFooterKeys>>>,
  Assert<Equal<Docs.RowDragFields, Pick<TableProps, RowDragKeys>>>,
  Assert<Equal<Docs.RowDragFields<Row>, Pick<TableProps<Row>, RowDragKeys>>>,
  Assert<Equal<Docs.ColumnOrderFields, Pick<TableProps, ColumnOrderKeys>>>,
  Assert<Equal<Docs.ColumnOrderFields, Pick<TableProps<Row>, ColumnOrderKeys>>>,
]

/** Query declarations preserve defaults, distinct request params and all method signatures. */
export type QueryDeclarationContracts = [
  Assert<
    Equal<
      Docs.TableQueryFieldTransforms<QueryValues, QueryParams>,
      Public.TableQueryFieldTransforms<QueryValues, QueryParams>
    >
  >,
  Assert<Equal<Docs.TableQuerySubmitOptions<object>, Public.TableQuerySubmitOptions<object>>>,
  Assert<
    Equal<Docs.TableQuerySubmitOptions<QueryValues>, Public.TableQuerySubmitOptions<QueryValues>>
  >,
  Assert<Equal<Docs.UseTableQueryOptions<object>, Public.UseTableQueryOptions<object>>>,
  Assert<Equal<Docs.UseTableQueryOptions<Row>, Public.UseTableQueryOptions<Row>>>,
  Assert<
    Equal<
      Docs.UseTableQueryOptions<QueryValues, QueryParams>,
      Public.UseTableQueryOptions<QueryValues, QueryParams>
    >
  >,
  Assert<Equal<Docs.UseTableQueryReturn<object>, Public.UseTableQueryReturn<object>>>,
  Assert<Equal<Docs.UseTableQueryReturn<Row>, Public.UseTableQueryReturn<Row>>>,
  Assert<
    Equal<
      Docs.UseTableQueryReturn<QueryValues, QueryParams>,
      Public.UseTableQueryReturn<QueryValues, QueryParams>
    >
  >,
  Assert<Equal<typeof Docs.useTableQuery, typeof Public.useTableQuery>>,
  Assert<Equal<Docs.TableQueryFieldContext<object>, Public.TableQueryFieldContext<object>>>,
  Assert<
    Equal<Docs.TableQueryFieldContext<QueryValues>, Public.TableQueryFieldContext<QueryValues>>
  >,
  Assert<Equal<Docs.TableQueryField, Public.TableQueryField>>,
  Assert<Equal<Docs.TableQueryField<QueryValues>, Public.TableQueryField<QueryValues>>>,
  Assert<Equal<Docs.TableQueryColumn<Row>, Public.TableQueryColumn<Row>>>,
  Assert<Equal<Docs.TableQueryColumn<Row, QueryValues>, Public.TableQueryColumn<Row, QueryValues>>>,
  Assert<Equal<typeof Docs.deriveTableQueryFields, typeof Public.deriveTableQueryFields>>,
  Assert<Equal<Docs.TableQueryLocale, Public.TableQueryLocale>>,
  Assert<
    Equal<Docs.TableQueryValidationContext<object>, Public.TableQueryValidationContext<object>>
  >,
  Assert<
    Equal<
      Docs.TableQueryValidationContext<QueryValues>,
      Public.TableQueryValidationContext<QueryValues>
    >
  >,
  Assert<Equal<Docs.TableQueryProps, Public.TableQueryProps>>,
  Assert<Equal<Docs.TableQueryProps<Row>, Public.TableQueryProps<Row>>>,
  Assert<
    Equal<
      Docs.TableQueryProps<QueryValues, QueryParams, Row>,
      Public.TableQueryProps<QueryValues, QueryParams, Row>
    >
  >,
  Assert<Equal<Docs.TableQuerySubmitter, Public.TableQuerySubmitter>>,
  Assert<Equal<Docs.TableQueryFooterContext, Public.TableQueryFooterContext>>,
  Assert<
    Equal<Docs.TableQueryFooterContext<QueryValues>, Public.TableQueryFooterContext<QueryValues>>
  >,
  Assert<Equal<Docs.TableQueryFieldSlotProps, Public.TableQueryFieldSlotProps>>,
  Assert<
    Equal<Docs.TableQueryFieldSlotProps<QueryValues>, Public.TableQueryFieldSlotProps<QueryValues>>
  >,
  Assert<Equal<Docs.TableQueryActionSlotProps, Public.TableQueryActionSlotProps>>,
  Assert<Equal<Docs.TableQuerySlots, Public.TableQuerySlots>>,
  Assert<Equal<Docs.TableQuerySlots<QueryValues>, Public.TableQuerySlots<QueryValues>>>,
  Assert<Equal<Docs.TableQueryInstance, Public.TableQueryInstance>>,
]

/** The controls registry uses the same public unique symbol and host component types. */
export type ControlDeclarationContracts = [
  Assert<Equal<Docs.TableBuiltinControlValueType, Public.TableBuiltinControlValueType>>,
  Assert<Equal<Docs.TableControlValueType, Public.TableControlValueType>>,
  Assert<Equal<Docs.TableControlContext, Public.TableControlContext>>,
  Assert<Equal<Docs.TableControlLightFilterOptions, Public.TableControlLightFilterOptions>>,
  Assert<Equal<Docs.TableControlRenderer, Public.TableControlRenderer>>,
  Assert<Equal<typeof Docs.TABLE_QUERY_FORM_ADAPTER, typeof Public.TABLE_QUERY_FORM_ADAPTER>>,
  Assert<Equal<Docs.TableQueryFormAdapter, Public.TableQueryFormAdapter>>,
  Assert<Equal<Docs.TableControls, Public.TableControls>>,
  Assert<Equal<Docs.TableControlComponents, Public.TableControlComponents>>,
]

/** Compare complete row editing and column editing interfaces against the public entry. */
export type EditingDeclarationContracts = [
  Assert<Equal<typeof Docs.useTableEdit, typeof Public.useTableEdit>>,
  Assert<Equal<Docs.TableEditContext<object>, Public.TableEditContext<object>>>,
  Assert<Equal<Docs.TableEditContext<Row>, Public.TableEditContext<Row>>>,
  Assert<Equal<Docs.TableEditDraftContext<object>, Public.TableEditDraftContext<object>>>,
  Assert<Equal<Docs.TableEditDraftContext<Row>, Public.TableEditDraftContext<Row>>>,
  Assert<Equal<Docs.TableEditAddConfig, Public.TableEditAddConfig>>,
  Assert<Equal<Docs.TableEditValidationErrors, Public.TableEditValidationErrors>>,
  Assert<Equal<Docs.TableEditError, Public.TableEditError>>,
  Assert<Equal<Docs.TableEditValidationResult<object>, Public.TableEditValidationResult<object>>>,
  Assert<Equal<Docs.TableEditValidationResult<Row>, Public.TableEditValidationResult<Row>>>,
  Assert<Equal<Docs.UseTableEditOptions<object>, Public.UseTableEditOptions<object>>>,
  Assert<Equal<Docs.UseTableEditOptions<Row>, Public.UseTableEditOptions<Row>>>,
  Assert<Equal<Docs.UseTableEditReturn<object>, Public.UseTableEditReturn<object>>>,
  Assert<Equal<Docs.UseTableEditReturn<Row>, Public.UseTableEditReturn<Row>>>,
  Assert<Equal<typeof Docs.useTableEditable, typeof Public.useTableEditable>>,
  Assert<Equal<Docs.TableEditableFieldContext<object>, Public.TableEditableFieldContext<object>>>,
  Assert<Equal<Docs.TableEditableFieldContext<Row>, Public.TableEditableFieldContext<Row>>>,
  Assert<Equal<Docs.TableColumnEditor<object>, Public.TableColumnEditor<object>>>,
  Assert<Equal<Docs.TableColumnEditor<Row>, Public.TableColumnEditor<Row>>>,
  Assert<Equal<Docs.TableEditableCellContext<object>, Public.TableEditableCellContext<object>>>,
  Assert<Equal<Docs.TableEditableCellContext<Row>, Public.TableEditableCellContext<Row>>>,
  Assert<Equal<Docs.UseTableEditableOptions<object>, Public.UseTableEditableOptions<object>>>,
  Assert<Equal<Docs.UseTableEditableOptions<Row>, Public.UseTableEditableOptions<Row>>>,
  Assert<Equal<Docs.UseTableEditableReturn<object>, Public.UseTableEditableReturn<object>>>,
  Assert<Equal<Docs.UseTableEditableReturn<Row>, Public.UseTableEditableReturn<Row>>>,
  Assert<
    Equal<
      Docs.VTableEditCellProps,
      Pick<
        PropInputs<Parameters<typeof Public.VTableEditCell<Record<string, unknown>>>[0]>,
        'edit' | 'cell' | 'emptyText' | 'editIcon' | 'layout' | 'errorPlacement' | 'ui'
      >
    >
  >,
  Assert<
    Equal<
      Docs.VTableEditCellProps<Row>,
      Pick<
        PropInputs<Parameters<typeof Public.VTableEditCell<Row>>[0]>,
        'edit' | 'cell' | 'emptyText' | 'editIcon' | 'layout' | 'errorPlacement' | 'ui'
      >
    >
  >,
  Assert<
    Equal<
      Docs.VTableEditShellProps<Row>,
      Pick<
        PropInputs<Parameters<typeof Public.VTableEditShell<Row>>[0]>,
        'cell' | 'original' | 'layout' | 'fill' | 'error' | 'errorPlacement' | 'ui'
      >
    >
  >,
]

/** Column preference declarations retain writable columns, readonly state and void methods. */
export type ColumnStateDeclarationContracts = [
  Assert<Equal<Docs.TableColumnStateValue, Public.TableColumnStateValue>>,
  Assert<Equal<Docs.TableColumnState, Public.TableColumnState>>,
  Assert<Equal<Docs.UseColumnStateOptions, Public.UseColumnStateOptions>>,
  Assert<Equal<typeof Docs.useColumnState, typeof Public.useColumnState>>,
  Assert<
    Equal<
      ReturnType<typeof Docs.useColumnState<object>>,
      ReturnType<typeof Public.useColumnState<object>>
    >
  >,
  Assert<
    Equal<
      ReturnType<typeof Docs.useColumnState<Row>>,
      ReturnType<typeof Public.useColumnState<Row>>
    >
  >,
]
