<script setup lang="ts" generic="TRecord extends object = Record<string, unknown>">
import { computed, h, inject, nextTick, ref, shallowRef, watch, type VNodeChild } from 'vue'
import { Button, Tooltip, useTheme, VTABLE_GUILD_INJECTION_KEY } from '@vtable-guild/core'
import { EditOutlinedIcon } from '@vtable-guild/icons'
import { resolveTableThemePreset } from '@vtable-guild/theme'
import { TABLE_CONTEXT_KEY, type TableContext } from '../context'
import type {
  TableEditCellUiSlots,
  TableEditErrorPlacement,
  TableEditLayout,
  UseTableEditableReturn,
} from '../types/editable'
import type { TableBodyCellSlotProps } from '../types/table'
import type { TableFieldRenderers } from '../types/renderers'
import { getEllipsisConfig, resolveCellLabel, resolveCellDisplay } from '../utils/cell'
import { renderCellDisplay } from './renderCellDisplay'

export type VTableEditCellEdit<TRecord extends object> = Pick<
  UseTableEditableReturn<TRecord>,
  'renderEditor'
> &
  Partial<
    Pick<
      UseTableEditableReturn<TRecord>,
      'trigger' | 'layout' | 'errorPlacement' | 'getCell' | 'canEditCell' | 'startCell' | 'ui'
    >
  >

defineOptions({ name: 'VTableEditCell', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    edit: VTableEditCellEdit<TRecord>
    cell: TableBodyCellSlotProps<TRecord>
    emptyText?: string
    editIcon?: boolean
    /** Overrides the layout configured on useTableEditable for this cell. */
    layout?: TableEditLayout
    /** Overrides the error placement configured on useTableEditable for this cell. */
    errorPlacement?: TableEditErrorPlacement
    ui?: Partial<Record<TableEditCellUiSlots, string>>
  }>(),
  {
    emptyText: undefined,
    editIcon: true,
    layout: undefined,
    errorPlacement: undefined,
    ui: undefined,
  },
)

const slots = defineSlots<{
  default?: (props: TableBodyCellSlotProps<TRecord>) => VNodeChild
  icon?: (props: TableBodyCellSlotProps<TRecord>) => VNodeChild
}>()

const vtg = inject(VTABLE_GUILD_INJECTION_KEY, null)
const tableContext = inject(TABLE_CONTEXT_KEY, {} as TableContext)
const mergedUi = computed(() =>
  props.ui || props.edit.ui ? { ...(props.edit.ui ?? {}), ...(props.ui ?? {}) } : undefined,
)
const { slots: themeSlots } = useTheme(
  'table',
  computed(() => resolveTableThemePreset(vtg?.themePreset ?? 'antdv')),
  {
    get ui() {
      return mergedUi.value
    },
  },
)

const cellMode = computed(() => props.edit.trigger === 'click')
const activeField = computed(() => (cellMode.value ? props.edit.getCell?.(props.cell) : undefined))
const isTriggerable = computed(
  () => cellMode.value && !activeField.value && Boolean(props.edit.canEditCell?.(props.cell)),
)

const editorHostRef = shallowRef<HTMLElement | null>(null)
const triggerRef = shallowRef<HTMLButtonElement | null>(null)
const valueRef = shallowRef<HTMLElement | null>(null)
const ellipsisOpen = ref(false)

watch(
  () => Boolean(activeField.value),
  (editing, wasEditing) => {
    if (!wasEditing || editing) return
    const activeEl = typeof document !== 'undefined' ? document.activeElement : null
    const focusWasInside = Boolean(activeEl && editorHostRef.value?.contains(activeEl))
    if (!focusWasInside) return
    void nextTick(() => {
      if (triggerRef.value?.isConnected) {
        triggerRef.value.focus({ preventScroll: true })
      }
    })
  },
  { flush: 'sync' },
)

const stable = computed(() => (props.layout ?? props.edit.layout ?? 'stable') === 'stable')

function displayOf(cell: TableBodyCellSlotProps<TRecord>) {
  const emptyText = props.emptyText ?? tableContext.columnEmptyText?.value
  const value = resolveCellDisplay(cell, {
    renderers: tableContext.renderers?.value as TableFieldRenderers<TRecord> | undefined,
    locale: tableContext.localeName?.value,
    columnEmptyText: emptyText,
  })
  if (value.content === '' && emptyText && resolveCellLabel(cell).content === '') {
    return { ...value, content: emptyText }
  }
  return value
}

const display = computed(() => displayOf(props.cell))

const Display = () => renderCellDisplay(display.value, tableContext.subThemeSlots ?? themeSlots)

// The hidden copy shows the cell as it was before editing, which is not always props.cell.
function renderDisplay(cell: TableBodyCellSlotProps<TRecord>) {
  return renderCellDisplay(displayOf(cell), tableContext.subThemeSlots ?? themeSlots)
}

// An explicit display slot owns the content. Its tooltip can still use the plain enum or field text.
function tooltipText() {
  return slots.default ? resolveCellLabel(props.cell).tooltipText : display.value.tooltipText
}

const ellipsisConfig = computed(() => getEllipsisConfig(props.cell.column))
const valueClass = computed(() => [
  themeSlots.editTriggerValue(),
  ellipsisConfig.value.enabled && themeSlots.bodyCellEllipsis(),
])

const columnTitleText = computed(() => {
  const title = props.cell.column.title
  if (typeof title === 'string' || typeof title === 'number') return String(title)
  return ''
})

const triggerTitle = computed(() => {
  const action = tableContext.locale?.value.cell?.clickToEdit ?? '点击编辑'
  return columnTitleText.value ? `${action}${columnTitleText.value}` : action
})

const triggerAriaLabel = computed(() => {
  const action = tableContext.locale?.value.cell?.edit ?? '编辑'
  const head = columnTitleText.value ? `${action}${columnTitleText.value}` : action
  const value = tooltipText()
  return value ? `${head}，${value}` : head
})

function updateEllipsisTooltip() {
  const el = valueRef.value
  const text = tooltipText()
  ellipsisOpen.value = Boolean(
    el && text && (el.scrollWidth > el.clientWidth || el.scrollHeight > el.clientHeight),
  )
}

function closeEllipsisTooltip() {
  ellipsisOpen.value = false
}

function handleTriggerClick() {
  ellipsisOpen.value = false
  void props.edit.startCell?.(props.cell.record, props.cell.column)
}

// Hidden copy of the trigger for the pre-edit cell: same value node and icon, so the
// editing cell keeps exactly the size it had while it was displayed.
function renderTriggerCopy(cell: TableBodyCellSlotProps<TRecord>) {
  return h('span', { class: themeSlots.editTrigger() }, [
    h('span', { class: valueClass.value }, [slots.default?.(cell) ?? renderDisplay(cell)]),
    props.editIcon
      ? h('span', { class: themeSlots.editTriggerIcon() }, [
          slots.icon?.(cell) ?? h(EditOutlinedIcon),
        ])
      : null,
  ])
}

// This bridge has a stable component identity so a draft update preserves focus and host state.
const Render = () =>
  props.edit.renderEditor(
    {
      ...props.cell,
      value: props.cell.text,
      renderIndex: props.cell.index,
    },
    mergedUi.value,
    {
      layout: props.layout,
      errorPlacement: props.errorPlacement,
      sizer: cellMode.value ? renderTriggerCopy : slots.default,
    },
  )
</script>

<template>
  <template v-if="!cellMode">
    <Render />
  </template>
  <div
    v-else-if="activeField"
    ref="editorHostRef"
    :class="themeSlots.editCell()"
    :data-vtg-edit-layout="stable ? 'stable' : undefined"
  >
    <Render />
    <Button
      v-if="activeField.cellEdit && activeField.disabled && edit.canEditCell?.(cell) === false"
      type="link"
      size="sm"
      @click.stop="activeField.cellEdit.cancel()"
    >
      {{ tableContext.locale?.value.cell?.cancelEdit ?? '取消编辑' }}
    </Button>
  </div>
  <button
    v-else-if="isTriggerable"
    ref="triggerRef"
    type="button"
    :class="themeSlots.editTrigger()"
    :title="triggerTitle"
    :aria-label="triggerAriaLabel"
    @click="handleTriggerClick"
  >
    <Tooltip
      v-if="ellipsisConfig.enabled && ellipsisConfig.showTitle"
      block
      :title="tooltipText()"
      placement="top"
      :open="ellipsisOpen"
    >
      <span
        ref="valueRef"
        :class="valueClass"
        @mouseenter="updateEllipsisTooltip"
        @mouseleave="closeEllipsisTooltip"
      >
        <slot v-bind="cell"><Display /></slot>
      </span>
    </Tooltip>
    <span v-else ref="valueRef" :class="valueClass">
      <slot v-bind="cell"><Display /></slot>
    </span>
    <span v-if="editIcon" :class="themeSlots.editTriggerIcon()" aria-hidden="true">
      <slot name="icon" v-bind="cell">
        <EditOutlinedIcon />
      </slot>
    </span>
  </button>
</template>
