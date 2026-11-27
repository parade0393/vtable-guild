import {
  computed,
  defineComponent,
  inject,
  nextTick,
  onBeforeMount,
  onBeforeUnmount,
  shallowRef,
  watch,
  type PropType,
} from 'vue'
import { useTheme, VTABLE_GUILD_INJECTION_KEY } from '@vtable-guild/core'
import { resolveTableThemePreset } from '@vtable-guild/theme'
import type {
  TableControlCellCommitMode,
  TableControlCellCommitReason,
  TableControlContext,
  TableControls,
} from '../types/controls'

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
  },
  setup(props) {
    const vtg = inject(VTABLE_GUILD_INJECTION_KEY, null)
    const { slots } = useTheme(
      'table',
      computed(() => resolveTableThemePreset(vtg?.themePreset ?? 'antdv')),
      props,
    )
    const rootRef = shallowRef<HTMLElement | null>(null)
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
      const container = rootRef.value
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
      const container = rootRef.value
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
        <div ref={rootRef} class={slots.editCell()} onFocusout={handleFocusout}>
          <div class={slots.editControl()} data-invalid={field.error ? true : undefined}>
            {renderer(controlContext)}
          </div>
          {field.error ? (
            <span class={slots.editError()} role="alert">
              {field.error}
            </span>
          ) : null}
        </div>
      )
    }
  },
})
