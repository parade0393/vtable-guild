import { computed, defineComponent, inject, shallowRef, type PropType, type VNodeChild } from 'vue'
import { Tooltip, useTheme, VTABLE_GUILD_INJECTION_KEY } from '@vtable-guild/core'
import { resolveTableThemePreset } from '@vtable-guild/theme'
import type { TableEditErrorPlacement, TableEditLayout } from '../types/editable'
import type { TableFieldRenderers } from '../types/renderers'
import type { TableBodyCellSlotProps } from '../types/table'
import { TABLE_CONTEXT_KEY, type TableContext } from '../context'
import { getByDataIndex } from '../composables/useColumns'
import { getEllipsisConfig, resolveCellDisplay, transformBodyCellText } from '../utils/cell'
import { renderCellDisplay } from './renderCellDisplay'

type DisplayCell = TableBodyCellSlotProps<Record<string, unknown>>

/**
 * Layout of an editing cell, shared by the registered editors and VTableEditShell:
 * a hidden copy of the display state, the control stacked over it, and the error.
 */
export default defineComponent({
  name: 'TableEditFrame',
  props: {
    ui: Object as PropType<Record<string, string>>,
    /** 'flow' keeps the DOM of a control that sizes its own cell. */
    layout: { type: String as PropType<TableEditLayout>, default: 'flow' },
    /** The live bodyCell slot context, when there is a display state to copy. */
    displayCell: Object as PropType<DisplayCell>,
    original: Object as PropType<Record<string, unknown>>,
    sizer: Function as PropType<(cell: DisplayCell) => VNodeChild>,
    /** Reserve one line of text when the hidden layer may be empty; implied without displayCell. */
    strut: Boolean,
    /** Stretch the control to the height of the cell; for multi-line controls. Implies strut. */
    fill: Boolean,
    error: String,
    errorPlacement: { type: String as PropType<TableEditErrorPlacement>, default: 'inline' },
    onFocusout: Function as PropType<(event: FocusEvent) => void>,
  },
  setup(props, { slots: content, expose }) {
    const vtg = inject(VTABLE_GUILD_INJECTION_KEY, null)
    const tableContext = inject(TABLE_CONTEXT_KEY, {} as TableContext)
    const { slots } = useTheme(
      'table',
      computed(() => resolveTableThemePreset(vtg?.themePreset ?? 'antdv')),
      props,
    )
    const rootRef = shallowRef<HTMLElement | null>(null)
    const controlRef = shallowRef<HTMLElement | null>(null)
    const hovered = shallowRef(false)
    const focused = shallowRef(false)
    expose({ control: controlRef })

    const displayCell = computed(() => {
      const { displayCell: cell, original } = props
      if (!cell || !original || original === cell.record) return cell
      const { column, index } = cell
      const transform = tableContext.transformCellText
      if (column.dataIndex === undefined && !transform) return { ...cell, record: original }
      return transformBodyCellText(
        { text: getByDataIndex(original, column.dataIndex), record: original, column, index },
        transform,
      )
    })

    // Hidden copy of the display state. It alone gives the cell its intrinsic size, so the
    // column keeps its width and the row its height while the control is mounted.
    function renderSizer() {
      const cell = displayCell.value
      // A new row has nothing to copy. The layer is still rendered, empty: the control is
      // pulled back by one full line, which only lands on the cell if this layer fills that line.
      const display = !cell
        ? null
        : props.sizer
          ? props.sizer(cell)
          : renderCellDisplay(
              resolveCellDisplay(cell, {
                renderers: tableContext.renderers?.value as
                  | TableFieldRenderers<Record<string, unknown>>
                  | undefined,
                locale: tableContext.localeName?.value,
                columnEmptyText: tableContext.columnEmptyText?.value,
              }),
              tableContext.subThemeSlots ?? slots,
            )
      return (
        <div
          class={[
            slots.editSizer(),
            // The ellipsis wrapper stops clipping while editing; the copy clips itself instead.
            cell && getEllipsisConfig(cell.column).enabled && slots.bodyCellEllipsis(),
          ]}
          aria-hidden="true"
        >
          {display}
        </div>
      )
    }

    return () => {
      const stable = props.layout === 'stable'
      const tooltip = props.errorPlacement === 'tooltip'
      const error = props.error || undefined
      return (
        <div
          ref={rootRef}
          class={slots.editCell()}
          data-vtg-edit-layout={stable ? 'stable' : undefined}
          onMouseenter={() => (hovered.value = true)}
          onMouseleave={() => (hovered.value = false)}
          onFocusin={() => (focused.value = true)}
          onFocusout={(event: FocusEvent) => {
            const related = event.relatedTarget as Node | null
            if (!related || !rootRef.value?.contains(related)) {
              focused.value = false
            }
            props.onFocusout?.(event)
          }}
        >
          {stable ? renderSizer() : null}
          {stable && (props.strut || props.fill || !props.displayCell) ? (
            <span class={slots.editSizer()} data-vtg-edit-strut="true" aria-hidden="true">
              {'​'}
            </span>
          ) : null}
          <div
            ref={controlRef}
            class={slots.editControl()}
            data-invalid={error ? true : undefined}
            data-vtg-edit-layout={stable ? 'stable' : undefined}
            // An inline error sits below the control, which then has to stay inside its row.
            data-vtg-edit-bleed={stable && (!error || tooltip) ? 'true' : undefined}
            data-vtg-edit-fill={stable && props.fill ? 'true' : undefined}
            data-vtg-edit-error={tooltip ? 'tooltip' : undefined}
          >
            {tooltip ? (
              // The title is never null: Tooltip drops its wrapper without one, which would
              // remount the control and lose focus whenever the error comes or goes.
              <Tooltip
                block
                title={error ?? ''}
                placement="top"
                color="var(--vtg-cell-error)"
                open={Boolean(error) && (hovered.value || focused.value)}
              >
                {content.default?.()}
              </Tooltip>
            ) : (
              content.default?.()
            )}
          </div>
          {error ? (
            <span
              class={slots.editError()}
              data-vtg-edit-layout={stable ? 'stable' : undefined}
              data-vtg-edit-error={tooltip ? 'tooltip' : undefined}
              role="alert"
            >
              {error}
            </span>
          ) : null}
        </div>
      )
    }
  },
})
