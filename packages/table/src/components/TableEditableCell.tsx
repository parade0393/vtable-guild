import {
  defineComponent,
  nextTick,
  onBeforeMount,
  onBeforeUnmount,
  shallowRef,
  watch,
  type PropType,
  type VNodeChild,
} from 'vue'
import type {
  TableControlCellCommitMode,
  TableControlCellCommitReason,
  TableControlContext,
  TableControls,
} from '../types/controls'
import type { TableEditErrorPlacement, TableEditLayout } from '../types/editable'
import type { TableBodyCellSlotProps } from '../types/table'
import TableEditFrame from './TableEditFrame'

type TableEditableCellRuntimeContext = TableControlContext & {
  valueType: string
  autoFocusToken?: number
  consumeAutoFocus?: (token: number) => boolean
}

const FOCUSABLE_SELECTOR =
  'input:not([type="hidden"]):not(:disabled), textarea:not(:disabled), select:not(:disabled), [tabindex]:not([tabindex="-1"])'

export default defineComponent({
  name: 'TableEditableCell',
  props: {
    context: {
      type: Object as PropType<TableEditableCellRuntimeContext>,
      required: true,
    },
    controls: { type: Object as PropType<TableControls>, required: true },
    ui: Object as PropType<Record<string, string>>,
    /** 'flow' keeps the DOM of a control that sizes its own cell. */
    layout: { type: String as PropType<TableEditLayout>, default: 'flow' },
    /** The cell as displayed before editing; absent for a new row. */
    displayCell: Object as PropType<TableBodyCellSlotProps<Record<string, unknown>>>,
    sizer: Function as PropType<
      (cell: TableBodyCellSlotProps<Record<string, unknown>>) => VNodeChild
    >,
    /** Reserve one line of text when the hidden layer may be empty. */
    strut: Boolean,
    errorPlacement: { type: String as PropType<TableEditErrorPlacement>, default: 'inline' },
  },
  setup(props) {
    const frameRef = shallowRef<{ $el?: HTMLElement } | null>(null)
    const autoOpen = shallowRef(false)
    let popupOpen = false
    let popupChanged = false
    let closeTimer: ReturnType<typeof setTimeout> | undefined

    function clearPendingClose() {
      clearTimeout(closeTimer)
    }

    onBeforeUnmount(clearPendingClose)

    async function activate(token: number | undefined) {
      clearPendingClose()
      autoOpen.value = false
      popupOpen = false
      popupChanged = false
      if (token === undefined || !props.context.consumeAutoFocus?.(token)) return
      const field = props.context
      const open = props.controls[field.valueType]?.cellEdit?.autoOpen
      autoOpen.value = typeof open === 'function' ? open(field) : open === true
      await nextTick()
      const container = frameRef.value?.$el
      if (!container || props.context.autoFocusToken !== token) return
      const target = container.querySelector<HTMLElement>(FOCUSABLE_SELECTOR)
      target?.focus({ preventScroll: true })
      autoOpen.value = false
    }

    onBeforeMount(() => {
      void activate(props.context.autoFocusToken)
    })

    watch(
      () => props.context.autoFocusToken,
      (token) => void activate(token),
    )

    function resolveCommitMode(
      renderer: TableControls[string],
      field: TableEditableCellRuntimeContext,
    ): TableControlCellCommitMode {
      const policy = renderer.cellEdit?.commitOn
      if (typeof policy === 'function') return policy(field)
      return policy ?? 'blur'
    }

    function handleFocusout(event: FocusEvent) {
      const cellEdit = props.context.cellEdit
      if (!cellEdit || popupOpen || props.context.disabled) return
      const container = frameRef.value?.$el
      const related = event.relatedTarget as Node | null
      if (related && container?.contains(related)) return
      const renderer = props.controls[props.context.valueType]
      if (!renderer) return
      if (resolveCommitMode(renderer, props.context) !== 'blur') return
      cellEdit.commit('blur')
    }

    return () => {
      const field = props.context
      const renderer = props.controls[field.valueType]
      if (!renderer) throw new Error(`No table control registered for ${field.valueType}`)
      const controlContext = field.cellEdit
        ? {
            ...field,
            cellEdit: {
              autoOpen: autoOpen.value,
              commit: (reason: TableControlCellCommitReason = 'explicit') => {
                clearPendingClose()
                if (reason === 'change') popupChanged = true
                field.cellEdit!.commit(reason)
              },
              cancel: () => field.cellEdit!.cancel(),
              setPopupOpen: (open: boolean) => {
                clearPendingClose()
                popupOpen = open
                field.cellEdit!.setPopupOpen(open)
                if (open) popupChanged = false
                else if (!popupChanged && resolveCommitMode(renderer, field) === 'change') {
                  // Hosts can close before publishing the selected value in Vue's current update.
                  closeTimer = setTimeout(() => field.cellEdit!.commit('popup-close'), 0)
                }
              },
            },
          }
        : field
      return (
        <TableEditFrame
          ref={frameRef}
          ui={props.ui}
          layout={props.layout}
          displayCell={props.displayCell}
          sizer={props.sizer}
          strut={props.strut}
          fill={renderer.fill === true}
          error={field.error}
          errorPlacement={props.errorPlacement}
          onFocusout={handleFocusout}
        >
          {renderer(controlContext)}
        </TableEditFrame>
      )
    }
  },
})
