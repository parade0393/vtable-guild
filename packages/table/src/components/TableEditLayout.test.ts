import { afterEach, describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, ref, type PropType } from 'vue'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createVTableGuild } from '@vtable-guild/core'
import { useTableEditable } from '../composables/useTableEditable'
import type {
  TableEditErrorPlacement,
  TableEditLayout,
  UseTableEditableOptions,
} from '../types/editable'
import type { ColumnType, TableBodyCellSlotProps, TableColumnsType, TableProps } from '../types'
import type { TableControlContext } from '../types/controls'
import VTable from './VTable.vue'
import VTableEditCell from './VTableEditCell.vue'
import VTableEditShell from './VTableEditShell.vue'

interface Row {
  id: number
  name: string
  note: string
}

const wrappers: VueWrapper[] = []
afterEach(() => wrappers.splice(0).forEach((wrapper) => wrapper.unmount()))

const SIZER = '[aria-hidden="true"]:not([data-vtg-edit-strut])'
const STRUT = '[data-vtg-edit-strut="true"]'
const CONTROL = 'div[data-vtg-edit-layout="stable"]:has(> input)'
const CONTROL_TOOLTIP = 'div[data-vtg-edit-error="tooltip"]:has(> span > input)'

function setup(
  preset: 'antdv' | 'element-plus',
  options: Partial<UseTableEditableOptions<Row>> & {
    cellLayout?: TableEditLayout
    cellErrorPlacement?: TableEditErrorPlacement
    editIcon?: boolean
    columns?: TableColumnsType<Row>
    rows?: Row[]
    transformCellText?: TableProps<Row>['transformCellText']
  } = {},
) {
  const { cellLayout, cellErrorPlacement, editIcon, rows, transformCellText, ...editOptions } =
    options
  const source = ref<Row[]>(rows ?? [{ id: 1, name: 'Before', note: '' }])
  const columns: TableColumnsType<Row> = options.columns ?? [
    {
      dataIndex: 'name',
      title: 'Name',
      editor: { validate: (value) => (value ? undefined : 'Required') },
    },
    { dataIndex: 'note', title: 'Note', editor: {} },
  ]
  let edit!: ReturnType<typeof useTableEditable<Row>>
  const App = defineComponent({
    props: {
      layout: String as PropType<TableEditLayout>,
      errorPlacement: String as PropType<TableEditErrorPlacement>,
    },
    setup(props) {
      edit = useTableEditable<Row>({
        rowKey: 'id',
        mode: 'multiple',
        dataSource: source,
        createRecord: () => ({ id: 99, name: '', note: '' }),
        controls: {
          text: (field) =>
            h('input', {
              value: field.value,
              onInput: (event: Event) => field.onChange((event.target as HTMLInputElement).value),
            }),
        },
        ...editOptions,
        columns,
      })
      return () =>
        h(
          VTable<Row>,
          {
            rowKey: 'id',
            columns,
            dataSource: edit.records.value,
            pagination: false,
            transformCellText,
          },
          {
            bodyCell: (cell: TableBodyCellSlotProps<Row>) =>
              edit.getCell(cell) || (edit.trigger === 'click' && edit.canEditCell(cell))
                ? h(VTableEditCell<Row>, {
                    edit,
                    cell,
                    layout: props.layout,
                    errorPlacement: props.errorPlacement,
                    editIcon,
                  })
                : undefined,
          },
        )
    },
  })
  const wrapper = mount(App, {
    attachTo: document.body,
    props: { layout: cellLayout, errorPlacement: cellErrorPlacement },
    global: {
      plugins: [createVTableGuild({ themePreset: preset, locale: 'en-US', cssMode: 'tailwind4' })],
    },
  })
  wrappers.push(wrapper)
  return { wrapper, edit, source }
}

describe.each(['antdv', 'element-plus'] as const)('%s edit cell layout', (preset) => {
  it.each(['click', 'manual'] as const)(
    'keeps transformed text from the pre-edit record in the %s sizer',
    async (trigger) => {
      const { wrapper, edit, source } = setup(preset, {
        trigger,
        columns: [{ dataIndex: 'name', editor: { onValueChange: () => ({ note: 'changed' }) } }],
        rows: [{ id: 1, name: 'A', note: 'original' }],
        transformCellText: ({ text, record, index }) =>
          `${index + 1}. ${String(text)} (${record.note})`,
      })
      const cell = wrapper.get('tbody td')
      expect(cell.text()).toBe('1. A (original)')
      if (trigger === 'click') await cell.get('button').trigger('click')
      else edit.start(source.value[0])
      await nextTick()
      expect(cell.get(SIZER).text()).toBe('1. A (original)')
      await cell.get('input').setValue('B')
      expect(edit.getDraft(1)).toMatchObject({ name: 'B', note: 'changed' })
      expect(cell.get(SIZER).text()).toBe('1. A (original)')
    },
  )

  it('stacks the control over a hidden copy of the original value by default', async () => {
    const { wrapper, edit, source } = setup(preset)
    expect(edit.layout).toBe('stable')
    edit.start(source.value[0])
    await nextTick()
    const cell = wrapper.findAll('tbody td')[0]
    const root = cell.get('div[data-vtg-edit-layout="stable"]')
    const sizer = root.get(SIZER)
    expect(sizer.text()).toBe('Before')
    expect(sizer.classes()).toContain('invisible')
    const control = root.get(CONTROL)
    expect(control.attributes('data-vtg-edit-bleed')).toBe('true')

    // The copy keeps showing the saved value, not the draft, so typing cannot resize the column.
    await control.get('input').setValue('A much longer draft value')
    expect(root.get(SIZER).text()).toBe('Before')
  })

  it('keeps the control inside the row while an inline error is shown', async () => {
    const { wrapper, edit, source } = setup(preset)
    edit.start(source.value[0])
    await nextTick()
    const cell = wrapper.findAll('tbody td')[0]
    await cell.get('input').setValue('')
    await edit.save(1)
    await nextTick()
    expect(cell.get(CONTROL).attributes('data-vtg-edit-bleed')).toBeUndefined()
    const error = cell.get('[role="alert"]')
    expect(error.text()).toBe('Required')
    expect(error.attributes('data-vtg-edit-layout')).toBe('stable')
  })

  it('reserves one line for manually edited cells, including those of a new row', async () => {
    const { wrapper, edit } = setup(preset)
    edit.add()
    await nextTick()
    const added = wrapper.findAll('tbody tr').at(-1)!
    const cell = added.findAll('td')[0]
    // A new row has nothing to copy, but the empty layer still has to fill the first line:
    // the control is pulled back by a full line and would otherwise leave its cell.
    const sizer = cell.get(SIZER)
    expect(sizer.text()).toBe('')
    expect(sizer.classes()).toContain('basis-full')
    const strut = cell.get(STRUT)
    expect(strut.text()).toBe('​')
    expect(strut.attributes('aria-hidden')).toBe('true')
    const order = [...cell.get('div[data-vtg-edit-layout="stable"]').element.children]
    expect(order.indexOf(sizer.element)).toBe(0)
    expect(order.indexOf(cell.get(CONTROL).element)).toBe(2)
  })

  it('gives a new row the same layers when cells are edited on click', async () => {
    const { wrapper, edit } = setup(preset, { trigger: 'click' })
    edit.add()
    await nextTick()
    const added = wrapper.findAll('tbody tr').at(-1)!
    const cell = added.findAll('td')[0]
    await cell.get('button').trigger('click')
    await flushPromises()
    const roots = added.findAll('div[data-vtg-edit-layout="stable"]:has(> div > input)')
    expect(roots).toHaveLength(1)
    const sizer = roots[0].get(SIZER)
    expect(sizer.text()).toBe('')
    expect(sizer.classes()).toContain('basis-full')
    expect(sizer.findAll('svg')).toHaveLength(1)
    // Click mode keeps the trigger copy as its hidden layer and does not wrap editCell twice.
    expect(roots[0].find(STRUT).exists()).toBe(false)
    expect(cell.findAll('[data-vtg-edit-layout="stable"]')).toHaveLength(2)
  })

  it('stretches a control registered with fill to the height of its cell', async () => {
    const area = Object.assign(
      (field: TableControlContext) => h('textarea', { value: field.value as string }),
      { fill: true },
    )
    const name: ColumnType<Row> = { dataIndex: 'name', title: 'Name', editor: {} }
    const note: ColumnType<Row> = {
      dataIndex: 'note',
      title: 'Note',
      editor: { valueType: 'area' },
    }
    const columns: TableColumnsType<Row> = [name, note]
    const { wrapper, edit, source } = setup(preset, {
      trigger: 'click',
      columns,
      controls: { text: (field) => h('input', { value: field.value }), area },
    })
    await edit.startCell(source.value[0], note)
    await nextTick()
    const cell = wrapper.findAll('tbody td')[1]
    const control = cell.get('div[data-vtg-edit-layout="stable"]:has(> textarea)')
    expect(control.attributes('data-vtg-edit-fill')).toBe('true')
    expect(control.classes()).toContain('data-[vtg-edit-fill=true]:self-stretch')
    // An empty cell would otherwise collapse the hidden copy, and the stretched control with it.
    expect(cell.find(STRUT).exists()).toBe(true)

    await edit.cancelCell(1, note)
    await edit.startCell(source.value[0], name)
    await nextTick()
    const plain = wrapper.findAll('tbody td')[0]
    expect(plain.get(CONTROL).attributes('data-vtg-edit-fill')).toBeUndefined()

    const flow = setup(preset, { layout: 'flow', columns, controls: { text: area, area } })
    flow.edit.start(flow.source.value[0])
    await nextTick()
    expect(flow.wrapper.find('[data-vtg-edit-fill]').exists()).toBe(false)
  })

  it('renders the control alone in flow layout', async () => {
    const { wrapper, edit, source } = setup(preset, { layout: 'flow' })
    expect(edit.layout).toBe('flow')
    edit.start(source.value[0])
    await nextTick()
    const cell = wrapper.findAll('tbody td')[0]
    expect(cell.find('[data-vtg-edit-layout]').exists()).toBe(false)
    expect(cell.find('[data-vtg-edit-bleed]').exists()).toBe(false)
    expect(cell.find('[aria-hidden="true"]').exists()).toBe(false)
    expect(cell.get('input').element.value).toBe('Before')
  })

  it('lets the cell prop override the layout of useTableEditable', async () => {
    const stableOverFlow = setup(preset, { layout: 'flow', cellLayout: 'stable' })
    stableOverFlow.edit.start(stableOverFlow.source.value[0])
    await nextTick()
    expect(stableOverFlow.wrapper.find(`tbody td ${SIZER}`).exists()).toBe(true)

    const flowOverStable = setup(preset, { cellLayout: 'flow' })
    flowOverStable.edit.start(flowOverStable.source.value[0])
    await nextTick()
    expect(flowOverStable.wrapper.find('tbody td [data-vtg-edit-layout]').exists()).toBe(false)
  })

  it.each([true, false])(
    'copies the click trigger as the hidden layer, editIcon=%s',
    async (editIcon) => {
      const { wrapper } = setup(preset, { trigger: 'click', editIcon })
      const cell = wrapper.findAll('tbody td')[0]
      const trigger = cell.get('button')
      const triggerClasses = trigger.classes()
      const iconCount = trigger.findAll('svg').length
      expect(iconCount).toBe(editIcon ? 1 : 0)
      await trigger.trigger('click')
      await flushPromises()

      const sizer = cell.get(SIZER)
      const copy = sizer.get('span')
      expect(copy.classes()).toEqual(triggerClasses)
      expect(copy.text()).toBe('Before')
      expect(sizer.findAll('svg')).toHaveLength(iconCount)
      // A click-mode cell always has its trigger copy, so it needs no extra strut.
      expect(cell.find(STRUT).exists()).toBe(false)
      expect(cell.find('button').exists()).toBe(false)
    },
  )

  it('returns focus to the trigger when a stable cell stops editing', async () => {
    const { wrapper, edit } = setup(preset, { trigger: 'click' })
    const cell = wrapper.findAll('tbody td')[0]
    await cell.get('button').trigger('click')
    await flushPromises()
    cell.get('input').element.focus()
    await edit.cancelCell(1)
    await flushPromises()
    expect(document.activeElement).toBe(cell.get('button').element)
  })

  it('clips the hidden copy of an ellipsis column instead of the cell', async () => {
    const { wrapper, edit, source } = setup(preset, {
      columns: [{ dataIndex: 'name', title: 'Name', ellipsis: true, width: 80, editor: {} }],
    })
    edit.start(source.value[0])
    await nextTick()
    expect(wrapper.get(`tbody td ${SIZER}`).classes()).toContain('text-ellipsis')
  })

  it('shows a field error in a tooltip without growing the row or remounting the control', async () => {
    const { wrapper, edit, source } = setup(preset, { errorPlacement: 'tooltip' })
    expect(edit.errorPlacement).toBe('tooltip')
    edit.start(source.value[0])
    await nextTick()
    const cell = wrapper.findAll('tbody td')[0]
    const input = cell.get('input').element
    input.focus()
    await cell.get('input').setValue('')
    await edit.save(1)
    await flushPromises()

    const control = cell.get(CONTROL_TOOLTIP)
    expect(control.attributes('data-vtg-edit-bleed')).toBe('true')
    expect(control.attributes('data-invalid')).toBe('true')
    const error = cell.get('[role="alert"]')
    expect(error.text()).toBe('Required')
    expect(error.attributes('data-vtg-edit-error')).toBe('tooltip')
    expect(error.classes()).toContain('data-[vtg-edit-error=tooltip]:sr-only')
    // The focused cell opens its tooltip; the control is the same element and keeps focus.
    expect(document.querySelector('[role="tooltip"]')?.textContent).toBe('Required')
    expect(cell.get('input').element).toBe(input)
    expect(document.activeElement).toBe(input)

    await cell.get('input').setValue('Fixed')
    await edit.validateAll()
    await flushPromises()
    expect(cell.find('[role="alert"]').exists()).toBe(false)
    expect(cell.get('input').element).toBe(input)
    expect(document.activeElement).toBe(input)
  })

  it('opens the error tooltip only while the cell is hovered or focused', async () => {
    const { wrapper, edit, source } = setup(preset, { cellErrorPlacement: 'tooltip' })
    expect(edit.errorPlacement).toBe('inline')
    edit.start(source.value[0])
    await nextTick()
    const cell = wrapper.findAll('tbody td')[0]
    await cell.get('input').setValue('')
    await edit.save(1)
    await flushPromises()
    expect(cell.find(CONTROL_TOOLTIP).exists()).toBe(true)
    expect(document.querySelector('[role="tooltip"]')).toBeNull()
    const root = cell.get('div[data-vtg-edit-layout="stable"]')
    await root.trigger('mouseenter')
    expect(document.querySelector('[role="tooltip"]')?.textContent).toBe('Required')
    await root.trigger('mouseleave')
    await flushPromises()
    expect(document.querySelector('[role="tooltip"]')).toBeNull()
  })

  it('keeps the error tooltip open when focus moves between controls inside the cell', async () => {
    const { wrapper, edit, source } = setup(preset, {
      errorPlacement: 'tooltip',
      controls: {
        text: (field) =>
          h('div', [
            h('input', {
              value: field.value,
              onInput: (event: Event) => field.onChange((event.target as HTMLInputElement).value),
            }),
            h('button', { type: 'button', class: 'inner-clear' }, 'Clear'),
          ]),
      },
    })
    edit.start(source.value[0])
    await nextTick()
    const cell = wrapper.findAll('tbody td')[0]
    const input = cell.get('input').element
    const clear = cell.get('button.inner-clear').element
    input.focus()
    await cell.get('input').setValue('')
    await edit.save(1)
    await flushPromises()
    expect(document.querySelector('[role="tooltip"]')?.textContent).toBe('Required')

    // Moving focus inside the same cell keeps the tooltip open.
    await cell.get('input').trigger('focusout', { relatedTarget: clear })
    await nextTick()
    expect(document.querySelector('[role="tooltip"]')?.textContent).toBe('Required')

    // Leaving the cell closes the tooltip.
    await cell.get('button.inner-clear').trigger('focusout', { relatedTarget: document.body })
    await flushPromises()
    expect(document.querySelector('[role="tooltip"]')).toBeNull()
  })

  it('applies ui.editCell only once in click-to-edit mode', async () => {
    const { wrapper } = setup(preset, {
      trigger: 'click',
      ui: { editCell: 'custom-edit-cell' },
    })
    const cell = wrapper.findAll('tbody td')[0]
    await cell.get('button').trigger('click')
    await flushPromises()
    expect(cell.findAll('.custom-edit-cell')).toHaveLength(1)
  })

  it('wraps a hand-written control in the edit shell', async () => {
    const column = { dataIndex: 'name', title: 'Name' } as const
    const original: Row = { id: 1, name: 'Before', note: '' }
    const draft: Row = { id: 1, name: 'A much longer draft value', note: '' }
    const mountShell = (props: Record<string, unknown>, display?: boolean) => {
      const wrapper = mount(VTableEditShell<Row>, {
        attachTo: document.body,
        props: { cell: { text: draft.name, record: draft, index: 0, column }, ...props },
        slots: {
          default: () => h('input', { value: draft.name }),
          ...(display
            ? { display: (cell: TableBodyCellSlotProps<Row>) => h('b', `#${cell.record.name}`) }
            : {}),
        },
        global: {
          plugins: [
            createVTableGuild({ themePreset: preset, locale: 'en-US', cssMode: 'tailwind4' }),
          ],
        },
      })
      wrappers.push(wrapper)
      return wrapper
    }

    const shell = mountShell({ original })
    expect(shell.attributes('data-vtg-edit-layout')).toBe('stable')
    expect(shell.get(SIZER).text()).toBe('Before')
    expect(shell.find(STRUT).exists()).toBe(true)
    expect(shell.get(CONTROL).attributes('data-vtg-edit-bleed')).toBe('true')

    // Without an original the cell record itself is displayed, e.g. for a new row.
    expect(mountShell({}).get(SIZER).text()).toBe(draft.name)
    expect(mountShell({ original }, true).get(SIZER).html()).toContain('<b>#Before</b>')

    const failed = mountShell({ original, error: 'Required' })
    expect(failed.get('[role="alert"]').text()).toBe('Required')
    expect(failed.get(CONTROL).attributes('data-vtg-edit-bleed')).toBeUndefined()
    expect(
      mountShell({ original, error: 'Required', errorPlacement: 'tooltip' })
        .find(CONTROL_TOOLTIP)
        .exists(),
    ).toBe(true)

    expect(shell.get(CONTROL).attributes('data-vtg-edit-fill')).toBeUndefined()
    expect(mountShell({ original, fill: true }).get(CONTROL).attributes('data-vtg-edit-fill')).toBe(
      'true',
    )

    const flow = mountShell({ original, layout: 'flow', fill: true })
    expect(flow.find('[data-vtg-edit-fill]').exists()).toBe(false)
    expect(flow.find('[data-vtg-edit-layout]').exists()).toBe(false)
    expect(flow.find('[aria-hidden="true"]').exists()).toBe(false)
    expect(flow.get('input').element.value).toBe(draft.name)
  })

  it('gives a hand-written display slot the transformed original or the current slot text', async () => {
    const original: Row = { id: 1, name: 'A', note: 'original' }
    const draft: Row = { ...original, name: 'B', note: 'draft' }
    const snapshot = ref<Row | undefined>(original)
    const wrapper = mount(VTable<Row>, {
      props: {
        columns: [{ dataIndex: 'name' }],
        rowKey: 'id',
        dataSource: [draft],
        pagination: false,
        transformCellText: ({ text, record }) => `${String(text)} (${record.note})`,
      },
      slots: {
        bodyCell: (cell: TableBodyCellSlotProps<Row>) =>
          h(
            VTableEditShell<Row>,
            { cell, original: snapshot.value },
            {
              default: () => h('input'),
              display: (display: TableBodyCellSlotProps<Row>) => h('b', String(display.text)),
            },
          ),
      },
      global: { plugins: [createVTableGuild({ themePreset: preset })] },
    })
    wrappers.push(wrapper)
    expect(wrapper.get(SIZER).get('b').text()).toBe('A (original)')
    snapshot.value = undefined
    await nextTick()
    expect(wrapper.get(SIZER).get('b').text()).toBe('B (draft)')
  })
})
