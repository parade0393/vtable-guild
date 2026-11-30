import { isVNode, type VNodeChild } from 'vue'
import type {
  CellAdditionalProps,
  ColumnType,
  RenderedCell,
  TableBodyCellSlotProps,
  TransformCellText,
} from '../types'
import { ensureValidVNode } from './vnode'
import { resolveValueEnum } from './valueEnum'
import type { ColumnValueStatus } from '../types/presentation'
import type { TableFieldRenderers, TableFieldRenderResult } from '../types/renderers'
import { defaultTableRenderers } from '../renderers'

export interface ResolvedBodyCell {
  content: VNodeChild
  tooltipText?: string
  customCellProps?: CellAdditionalProps
  renderCellProps?: CellAdditionalProps
  colSpan: number
  rowSpan: number
  copyText?: string
  status?: ColumnValueStatus
  presentation?: TableFieldRenderResult['presentation']
  progress?: TableFieldRenderResult['progress']
}

function resolveTooltipText(value: unknown): string | undefined {
  if (value == null) return undefined
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'bigint') {
    return String(value)
  }
  return undefined
}

export function isRenderedCell(value: unknown): value is RenderedCell {
  return !!value && typeof value === 'object' && !Array.isArray(value) && !isVNode(value)
}

function isFieldRenderResult(value: unknown): value is TableFieldRenderResult {
  return isRenderedCell(value)
}

export function getCellSpan(
  props: CellAdditionalProps | undefined,
  axis: 'colSpan' | 'rowSpan',
): number | undefined {
  const raw = props?.[axis] ?? props?.[axis.toLowerCase() as 'colspan' | 'rowspan']

  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw
  }

  return undefined
}

export function omitCellProps(props: CellAdditionalProps | undefined): Record<string, unknown> {
  if (!props) return {}

  const {
    class: _class,
    className: _className,
    style: _style,
    colSpan: _colSpan,
    rowSpan: _rowSpan,
    colspan: _colspan,
    rowspan: _rowspan,
    ...rest
  } = props

  return rest
}

interface CellDisplayOptions<TRecord extends object> {
  columnEmptyText?: VNodeChild | false
  renderers?: TableFieldRenderers<TRecord>
  locale?: string
}

export type CellDisplay = Pick<
  ResolvedBodyCell,
  'content' | 'tooltipText' | 'status' | 'presentation' | 'progress'
>

export function resolveCellLabel<TRecord extends object>({
  column,
  text,
}: TableBodyCellSlotProps<TRecord>) {
  const item = resolveValueEnum(column.valueEnum, text)
  const content = item ? item.text : typeof text === 'boolean' ? String(text) : text
  return {
    content: content as VNodeChild,
    tooltipText: resolveTooltipText(content),
    status: item?.status,
  }
}

export function resolveCellDisplay<TRecord extends object>(
  cell: TableBodyCellSlotProps<TRecord>,
  options: CellDisplayOptions<TRecord>,
): CellDisplay {
  const { column, text } = cell
  const label = resolveCellLabel(cell)
  const { valueType } = column
  if (valueType && text != null) {
    const defaults = defaultTableRenderers as TableFieldRenderers<TRecord>
    const registry = options.renderers ?? defaults
    const renderer = Object.prototype.hasOwnProperty.call(registry, valueType)
      ? registry[valueType]
      : defaults[valueType]
    if (renderer) {
      const context = { ...cell, value: text, renderIndex: cell.index }
      const rendered = renderer({
        ...context,
        displayValue: label.content,
        status: label.status,
        fieldProps:
          typeof column.fieldProps === 'function'
            ? column.fieldProps(context)
            : (column.fieldProps ?? {}),
        locale: options.locale,
      })
      if (isFieldRenderResult(rendered)) {
        return {
          content: rendered.children,
          tooltipText: rendered.tooltipText ?? resolveTooltipText(rendered.children),
          status: rendered.status,
          presentation: rendered.presentation,
          progress: rendered.progress,
        }
      }
      return { content: rendered, tooltipText: resolveTooltipText(rendered), status: label.status }
    }
  }

  return {
    ...label,
    content:
      label.content ?? (options.columnEmptyText === false ? '' : options.columnEmptyText) ?? '',
  }
}

export function transformBodyCellText<TRecord extends object>(
  cell: TableBodyCellSlotProps<TRecord>,
  transform?: TransformCellText<TRecord>,
): TableBodyCellSlotProps<TRecord> {
  return transform ? { ...cell, text: transform(cell) } : cell
}

export function resolveBodyCell<TRecord extends Record<string, unknown>>(
  options: CellDisplayOptions<TRecord> & {
    text: unknown
    record: TRecord
    rowIndex: number
    column: ColumnType<TRecord>
    bodyCell?: ((props: TableBodyCellSlotProps<TRecord>) => VNodeChild) | undefined
    transformCellText?: TransformCellText<TRecord>
  },
): ResolvedBodyCell {
  const { text, record, rowIndex, column, bodyCell, transformCellText } = options
  const customCellProps = column.customCell?.(record, rowIndex, column)
  const cell = transformBodyCellText({ text, record, index: rowIndex, column }, transformCellText)

  let custom: { content: VNodeChild } | undefined
  let renderCellProps: CellAdditionalProps | undefined
  if (column.customRender) {
    const rendered = column.customRender({ ...cell, value: cell.text, renderIndex: rowIndex })
    if (isRenderedCell(rendered)) {
      custom = { content: rendered.children }
      renderCellProps = rendered.props
    } else {
      custom = { content: rendered }
    }
  } else if (bodyCell) {
    const slotContent = bodyCell(cell)
    if (ensureValidVNode(slotContent) !== null) custom = { content: slotContent }
  }

  const colSpan = getCellSpan(renderCellProps, 'colSpan') ?? getCellSpan(customCellProps, 'colSpan')
  const rowSpan = getCellSpan(renderCellProps, 'rowSpan') ?? getCellSpan(customCellProps, 'rowSpan')

  const display: CellDisplay = custom
    ? { content: custom.content, tooltipText: resolveCellLabel(cell).tooltipText }
    : resolveCellDisplay(cell, options)
  return {
    content: display.content,
    tooltipText: display.tooltipText,
    status: display.status,
    presentation: display.presentation,
    progress: display.progress,
    copyText: resolveTooltipText(cell.text),
    customCellProps,
    renderCellProps,
    colSpan: colSpan ?? 1,
    rowSpan: rowSpan ?? 1,
  }
}

/**
 * 解析 column.ellipsis 配置（与 ant-design-vue 对齐）。
 *
 * - `true` → 启用省略 + 省略 tooltip
 * - `{ showTitle: false }` → 启用省略，不显示 tooltip（即不渲染 hover 内容卡片）
 * - 其它 falsy → 不启用省略
 */
export function getEllipsisConfig(column: Pick<ColumnType, 'ellipsis'>): {
  enabled: boolean
  showTitle: boolean
} {
  const e = column.ellipsis
  if (e === true) return { enabled: true, showTitle: true }
  if (e && typeof e === 'object') return { enabled: true, showTitle: e.showTitle !== false }
  return { enabled: false, showTitle: false }
}
