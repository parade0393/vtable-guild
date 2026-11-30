<script setup lang="ts" generic="TRecord extends object = Record<string, unknown>">
import { h, type VNodeChild } from 'vue'
import type {
  TableEditCellUiSlots,
  TableEditErrorPlacement,
  TableEditLayout,
} from '../types/editable'
import type { TableBodyCellSlotProps } from '../types/table'
import TableEditFrame from './TableEditFrame'

type DisplayCell = TableBodyCellSlotProps<Record<string, unknown>>

defineOptions({ name: 'VTableEditShell' })

const props = withDefaults(
  defineProps<{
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
  }>(),
  {
    original: undefined,
    layout: 'stable',
    fill: false,
    error: undefined,
    errorPlacement: 'inline',
    ui: undefined,
  },
)

const slots = defineSlots<{
  /** The editing control. */
  default?: () => VNodeChild
  /** Content of the hidden layer; defaults to the column's display rendering. */
  display?: (props: TableBodyCellSlotProps<TRecord>) => VNodeChild
}>()

const Frame = () =>
  h(
    TableEditFrame,
    {
      ui: props.ui as Record<string, string> | undefined,
      layout: props.layout,
      displayCell: props.cell as unknown as DisplayCell,
      original: props.original as Record<string, unknown> | undefined,
      sizer: slots.display as ((cell: DisplayCell) => VNodeChild) | undefined,
      // A hand-written editor may open on a row whose cells are all empty.
      strut: true,
      fill: props.fill,
      error: props.error,
      errorPlacement: props.errorPlacement,
    },
    { default: () => slots.default?.() },
  )
</script>

<template>
  <Frame />
</template>
