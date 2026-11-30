import { computed, defineComponent, inject, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import type { CSSProperties, PropType } from 'vue'
import { cn, devWarn, VirtualList } from '@vtable-guild/core'
import type { ListRef, VirtualScrollInfo } from '@vtable-guild/core'
import TableRow from './TableRow'
import TableCell from './TableCell'
import TableEmpty from './TableEmpty'
import ExpandedRowTr from './ExpandedRowTr'
import ColGroup from './ColGroup'
import ColumnWidthRow from './ColumnWidthRow'
import { TABLE_CONTEXT_KEY, type TableContext } from '../context'
import type { ColumnMetrics } from '../composables/useColumnMetrics'
import { resolveFixedColumnRanges, useColumnWindow } from '../composables/useColumnWindow'
import { resolveRowDragClass } from '../composables/useRowDragSort'
import type { ColumnType, Key } from '../types'
import { getRowCompatClass } from '../utils/compat'
import { resolveRowKey } from '../utils/rowKey'
import { parseStylePxWidth, sumDeclaredColumnWidths } from '../utils/columnWidth'
import type { TableScrollToOptions } from '../types/instance'

type VirtualTableScrollInfo = VirtualScrollInfo & {
  maxX: number
}

/** 一行里的一个 DOM 位置：真实单元格，或补齐总宽用的占位。 */
type CellSlot = { index: number; spacer?: undefined } | { spacer: number; index?: undefined }

export default defineComponent({
  name: 'VirtualTableBody',
  props: {
    dataSource: { type: Array as PropType<Record<string, unknown>[]>, required: true },
    columns: { type: Array as PropType<ColumnType<Record<string, unknown>>[]>, required: true },
    tbodyClass: { type: String, required: true },
    rowClass: { type: String, required: true },
    tdClass: { type: String, required: true },
    emptyClass: { type: String, required: true },
    bodyCellEllipsisClass: { type: String, required: true },
    tableClass: { type: String, required: true },
    tableStyle: { type: Object as PropType<Record<string, string>>, default: undefined },
    rowKey: {
      type: [String, Function] as PropType<string | ((record: Record<string, unknown>) => Key)>,
      default: undefined,
    },
    height: { type: Number, required: true },
    itemHeight: { type: Number, required: true },
    /** 定高快路径开关，见 VTable 的 rowHeight prop */
    fixedHeight: { type: Boolean, default: false },
    /**
     * 横向虚拟化开关。由 VTable 判定完全部前提后才会为 true，
     * 这里只管渲染，不再重复校验。
     */
    virtualColumn: { type: Boolean, default: false },
    /** 从表头实测到的列宽。null 表示还没测到，此时渲染全部列。 */
    columnMetrics: { type: Object as PropType<ColumnMetrics | null>, default: null },
    /** Sync header scroll when virtual body scrolls horizontally */
    onVirtualScroll: {
      type: Function as PropType<(info: VirtualTableScrollInfo) => void>,
      default: undefined,
    },
    showScrollBar: {
      type: [Boolean, String] as PropType<boolean | 'optional' | 'hover'>,
      default: 'hover',
    },
  },
  setup(props, { expose }) {
    const tableContext = inject(TABLE_CONTEXT_KEY, {} as TableContext)
    const virtualListRef = ref<ListRef>()
    expose({
      scrollToTop: () => virtualListRef.value?.scrollTo({ top: 0 }),
      async scrollTo(options: TableScrollToOptions) {
        const list = virtualListRef.value
        if (!list) return false
        if (options.index !== undefined) {
          list.scrollTo({ index: options.index, align: options.align, offset: options.offset })
        } else if (options.top !== undefined) {
          list.scrollTo({ top: options.top })
        }
        // Core List's position form takes priority over index/key; apply X separately.
        if (options.left !== undefined) list.scrollTo({ left: options.left })
        await nextTick()
        if (virtualListRef.value !== list) return false
        // Programmatic X changes translate the filler without a native scroll event.
        // Publish the position so the header and the horizontal column window follow.
        emitVirtualScroll(list.getScrollInfo())
        return true
      },
    })

    /** 当前横向滚动偏移。与 Filler 的 `marginLeft: -offsetX` 同源。 */
    const offsetX = ref(0)
    /** 可视区宽度。列窗口的另一个自变量。 */
    const viewportWidth = ref(0)

    function emitVirtualScroll(info: VirtualScrollInfo) {
      offsetX.value = info.x
      props.onVirtualScroll?.({
        ...info,
        maxX: virtualListRef.value?.getHorizontalRange() ?? 0,
      })
    }

    function getRowKey(record: Record<string, unknown>, index: number): Key {
      return resolveRowKey(record, index, props.rowKey)
    }

    /**
     * VirtualList 的 itemKey。
     *
     * VirtualList 在**位置表重建**与**渲染**两条路径上都会调它，且都能给出该项在
     * `props.dataSource` 里的绝对下标（见 VirtualList 的 getKey / useChildren /
     * useHeights）。带上下标就不必对每个 item 做一次 O(总行数) 的 indexOf——
     * 位置表重建会逐行调一次 itemKey，那时整体就是 O(n²)：实测 1 万行约 14ms、
     * 4 万行约 225ms，且随行数平方增长；改成传下标后同样规模降到 1~3ms。
     *
     * `indexOf` 只作为漏传下标时的兜底保留；调用方都应传 index。
     */
    function itemKey(item: Record<string, unknown>, index?: number): Key {
      return resolveRowKey(item, index ?? props.dataSource.indexOf(item), props.rowKey)
    }

    /**
     * 传给 VirtualList 的内容宽度。
     *
     * 横向虚拟化开启时优先用实测总宽：声明宽度的求和会把 `auto` / 百分比列算成 0，
     * 横向滚动范围因此短一截，滚到底也露不出最后几列。实测值是浏览器算好的结果。
     *
     * 未开 virtualColumn 时必须把拖拽覆写算进去：表头 colgroup 已经变窄，
     * 若这里仍按 column.width 求和，横向 max 不收缩，表头被浏览器钳到新 max、
     * 表体还停在旧 offsetLeft，表现为最右连续拖窄后的错位。
     *
     * 有数字 scroll.x 时取 max(列宽之和, scroll.x)：tableStyle.width 钉在 scroll.x，
     * 列变窄后余量仍在表上，内容宽不能跟着列宽之和一起掉。
     */
    const scrollWidth = computed(() => {
      const measured = props.columnMetrics?.total
      if (measured && measured > 0) return measured
      const declared = sumDeclaredColumnWidths(props.columns, tableContext.columnWidths)
      const tablePx = parseStylePxWidth(props.tableStyle?.width)
      return Math.max(declared, tablePx)
    })

    const fixedRanges = computed(() => resolveFixedColumnRanges(props.columns))

    /**
     * 参与窗口计算的列宽。返回 null 即「这一帧不虚拟化列，渲染全部」。
     *
     * 首帧尚无测量结果、或可视区宽度还没量到时都会落到这里——宁可第一帧多渲染，
     * 也不要按错误宽度定位，那会直接表现为表头表体错位。
     */
    const windowWidths = computed(() => {
      if (!props.virtualColumn) return null
      if (viewportWidth.value <= 0) return null
      const metrics = props.columnMetrics
      if (!metrics || metrics.widths.length !== props.columns.length) return null
      return metrics.widths
    })

    const {
      active: columnWindowActive,
      start: windowStart,
      end: windowEnd,
      leftSpacer,
      rightSpacer,
    } = useColumnWindow({
      widths: () => windowWidths.value,
      leftFixedCount: () => fixedRanges.value.leftFixedCount,
      rightFixedStart: () => fixedRanges.value.rightFixedStart,
      offsetX: () => offsetX.value,
      viewportWidth: () => viewportWidth.value,
    })

    /**
     * 一行的 DOM 结构计划：
     * `[...左固定] [占位] [...窗口列] [占位] [...右固定]`
     *
     * 所有可见行共用同一份计划，每帧只算一次。固定列恒渲染、不参与窗口——
     * 它们是 `position: sticky`，必须留在 DOM 里。
     */
    const cellPlan = computed<CellSlot[]>(() => {
      const count = props.columns.length
      if (!columnWindowActive.value) {
        return Array.from({ length: count }, (_, index) => ({ index }))
      }

      const { leftFixedCount, rightFixedStart } = fixedRanges.value
      const plan: CellSlot[] = []
      for (let i = 0; i < leftFixedCount; i += 1) plan.push({ index: i })
      if (leftSpacer.value > 0) plan.push({ spacer: leftSpacer.value })
      for (let i = windowStart.value; i <= windowEnd.value; i += 1) plan.push({ index: i })
      if (rightSpacer.value > 0) plan.push({ spacer: rightSpacer.value })
      for (let i = rightFixedStart; i < count; i += 1) plan.push({ index: i })
      return plan
    })

    /**
     * 定高快路径的安全网：实测首行高度，与声明值不符就告警。
     *
     * 快路径下我们**不再测量**行高，声明错了不会报错，只会表现为行错位或空隙——
     * 这种失败很难归因。所以在 dev 构建里主动测一次，把静默错误变成显式提示。
     * 生产构建整段跳过，不产生强制回流。
     */
    function verifyFixedRowHeight(el: HTMLElement | undefined) {
      if (import.meta.env?.PROD || !props.fixedHeight || !el) return
      requestAnimationFrame(() => {
        const row = el.querySelector('tbody tr') as HTMLElement | null
        if (!row) return
        const actual = row.offsetHeight
        if (actual > 0 && Math.abs(actual - props.itemHeight) > 1) {
          devWarn(
            'vtable-row-height-mismatch',
            `[VTable] rowHeight 声明为 ${props.itemHeight}px，但实测首行为 ${actual}px。` +
              `定高快路径依赖两者一致，不一致会导致行错位或滚动位置偏移。` +
              `请改正 rowHeight，或去掉该 prop 回到实测路径（支持不定行高）。`,
          )
        }
      })
    }

    // ---- 可视区宽度 ----
    // 不能靠 onVirtualScroll 带回来的 maxX 推算：它只在滚动位置真的变了才触发，
    // 挂载后如果用户没横向滚过，宽度就永远停在 0，窗口会一直收不拢。
    let viewportObserver: ResizeObserver | null = null
    let observedViewport: HTMLElement | null = null

    function observeViewport(el: HTMLElement | null | undefined) {
      const target = el ?? null
      if (target === observedViewport) return

      if (viewportObserver && observedViewport) viewportObserver.unobserve(observedViewport)
      observedViewport = target

      if (target) {
        viewportWidth.value = target.clientWidth
        if (!viewportObserver && typeof ResizeObserver !== 'undefined') {
          viewportObserver = new ResizeObserver(() => {
            if (observedViewport) viewportWidth.value = observedViewport.clientWidth
          })
        }
        viewportObserver?.observe(target)
      }
    }

    onBeforeUnmount(() => {
      viewportObserver?.disconnect()
      viewportObserver = null
      observedViewport = null
    })

    // Update scroll state (for fixed column shadows) when VirtualList scrolls
    watch(
      () => virtualListRef.value,
      (ref) => {
        if (ref) {
          // Trigger initial scroll state update
          const info = ref.getScrollInfo()
          emitVirtualScroll(info)
          verifyFixedRowHeight(ref.nativeElement)
          observeViewport(ref.nativeElement)
        } else {
          observeViewport(null)
        }
      },
    )

    return () => {
      if (props.dataSource.length === 0) {
        return (
          <table
            data-vtg-table=""
            class={cn(props.tableClass, tableContext.compatClass?.('body'))}
            style={props.tableStyle}
          >
            <ColGroup columns={props.columns} />
            <ColumnWidthRow />
            <tbody class={props.tbodyClass}>
              <TableEmpty
                colSpan={props.columns.length || 1}
                emptyClass={props.emptyClass}
                tdClass={props.tdClass}
              />
            </tbody>
          </table>
        )
      }

      return (
        <VirtualList
          ref={virtualListRef}
          holderClass={tableContext.compatClass?.('body')}
          data={props.dataSource}
          height={props.height}
          itemHeight={props.itemHeight}
          itemKey={itemKey}
          scrollWidth={scrollWidth.value || undefined}
          disableHeightMeasure={props.fixedHeight}
          fullHeight={false}
          onVirtualScroll={emitVirtualScroll}
          showScrollBar={props.showScrollBar}
          style={{ overflow: 'hidden' } as CSSProperties}
        >
          {{
            default: ({
              item,
              index: absoluteIndex,
            }: {
              item: Record<string, unknown>
              index: number
              style: CSSProperties
              offsetX: number
            }) => {
              // VirtualList 的 index 即 props.dataSource 的绝对下标，直接使用，
              // 避免每可见行做一次 O(总行) 的 indexOf 扫描。
              const rIndex = absoluteIndex
              const key = getRowKey(item, rIndex)
              const exp = tableContext.expandable?.()
              const isExpanded = tableContext.isExpanded?.(key) ?? false
              const expandRowByClick = exp?.expandRowByClick ?? false
              const canExpand = tableContext.isRowExpandable?.(item) ?? false
              const rowClassName = tableContext.getRowClassName?.(item, rIndex)
              const userRowProps = tableContext.getRowProps?.(item, rIndex)
              // 仅在启用行拖拽时绑定，避免给所有表格的行都渲染 draggable="false"
              const rowDragBindings = tableContext.rowDrag?.enabled.value
                ? tableContext.rowDrag.getBindings(
                    item,
                    rIndex,
                    userRowProps as Record<string, unknown> | undefined,
                  )
                : undefined
              const rowProps = {
                ...userRowProps,
                ...rowDragBindings,
              }
              const dragStateClass = resolveRowDragClass(
                tableContext.rowDrag,
                key,
                tableContext.subThemeSlots,
              )
              // 必须先判 isTreeData：getFlattenRow 会读 rowMetaMap → 强制求值 flattenData，
              // 而非树数据下 flattenData 是 data.map(...)，10 万行就是 10 万个对象 + 10 万项 Map。
              // 挂载与每次排序（processedData 换引用）各付一次，是虚拟模式挂载随行数增长的主因。
              const treeRow = tableContext.isTreeData?.value
                ? tableContext.getFlattenRow?.(item)
                : undefined
              const rowIndent = treeRow?.level ?? 0
              const expandedRowClassName =
                typeof exp?.expandedRowClassName === 'function'
                  ? exp.expandedRowClassName(item, rIndex, rowIndent)
                  : exp?.expandedRowClassName

              const handleRowClick = expandRowByClick
                ? () => {
                    if (!canExpand) return
                    tableContext.toggleExpand?.(item, rIndex)
                  }
                : undefined

              const plan = cellPlan.value
              const widths = props.columnMetrics?.widths

              return (
                <table
                  data-vtg-table=""
                  class={props.tableClass}
                  style={{
                    ...props.tableStyle,
                    tableLayout: 'fixed',
                  }}
                >
                  {/*
                    这里刻意**不渲染 `<ColGroup>`**。

                    每个可见行都是一张独立的 `<table>`，若各自再带一份 colgroup，
                    列宽信息会按「可见行数 × 列数」重复：200 列 × 12 行 = 2400 个
                    纯布局用的 `<col>`，实测占我们 DOM 节点总数的近四成。

                    去掉它是安全的：本表 `table-layout: fixed` 且只有一个数据行，
                    按 CSS 2.1 §17.5.2.1，没有 col 时列宽由**首行单元格**决定，
                    而 TableCell 已经把同一份宽度写在每个 `<td>` 上了
                    （见 TableCell 的 cellStyle）。两者宽度来源一致，故渲染等价。

                    横向虚拟化进一步依赖这一点：窗口化之后这一行只剩十几个 `<td>`，
                    列宽只能由它们自己声明，所以 widthOverride 必须逐个写回。

                    注意：这让「虚拟模式不支持单元格合并」这条既有约束变得更硬——
                    colSpan 导致某个 `<td>` 被省略时，首行不再覆盖全部列，列宽会整体
                    错位，而不像以前那样由 colgroup 兜住。该组合本就有 devWarn 拦截
                    （见 Table.tsx 的 vtable-virtual-body-span）。
                  */}
                  <tbody
                    class={props.tbodyClass}
                    data-vtg-preserve-last-border={
                      absoluteIndex < props.dataSource.length - 1 ? '' : undefined
                    }
                  >
                    <TableRow
                      data-vtg-virtual-row=""
                      data-vtg-row-index={rIndex}
                      key={key}
                      rowClass={
                        cn(
                          props.rowClass,
                          rowClassName,
                          dragStateClass,
                          getRowCompatClass(tableContext, item, rIndex, rowIndent),
                        ) ?? ''
                      }
                      rowProps={rowProps}
                      onClick={handleRowClick}
                    >
                      {plan.map((slot, slotIndex) => {
                        if (slot.spacer !== undefined) {
                          /*
                            占位单元格。它落在窗口之外、被固定列或视口边界挡住，
                            永远不可见，所以刻意不套 tdClass——套上会在 bordered 模式下
                            画出一条无中生有的竖线，也会让 `last:border-r-0` 落到它头上。
                          */
                          return (
                            <td
                              key={`__vtg_spacer_${slotIndex}`}
                              style={{ width: `${slot.spacer}px`, padding: '0', border: '0' }}
                              aria-hidden="true"
                            />
                          )
                        }

                        const colIndex = slot.index
                        const column = props.columns[colIndex]
                        return (
                          <TableCell
                            key={column.key ?? String(column.dataIndex ?? colIndex)}
                            record={item}
                            rowIndex={rIndex}
                            column={column}
                            colIndex={colIndex}
                            widthOverride={widths?.[colIndex]}
                            tdClass={props.tdClass}
                            bodyCellEllipsisClass={props.bodyCellEllipsisClass}
                          />
                        )
                      })}
                    </TableRow>
                    {isExpanded && exp?.expandedRowRender ? (
                      <ExpandedRowTr
                        key={`${key}-expanded`}
                        record={item}
                        rowIndex={rIndex}
                        // 跨的是**实际渲染出来的**单元格数，不是列总数：
                        // 窗口化之后这一行只有十几个 td，按列总数跨会撑出多余的列。
                        colspan={plan.length}
                        rowIndent={rowIndent}
                        rowClass={props.rowClass}
                        rowClassName={rowClassName}
                        expandedRowClassName={expandedRowClassName}
                        tdClass={props.tdClass}
                        expandedRowRender={exp.expandedRowRender}
                      />
                    ) : null}
                  </tbody>
                </table>
              )
            },
          }}
        </VirtualList>
      )
    }
  },
})
