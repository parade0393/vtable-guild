import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { h, nextTick, ref } from 'vue'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createVTableGuild } from '@vtable-guild/core'
import { useTableEditable } from '../composables/useTableEditable'
import type { ColumnType, TableBodyCellSlotProps } from '../types'
import VTable from './VTable.vue'
import VTableEditCell from './VTableEditCell.vue'

type Row = { id: number; value: number }
const row: Row = { id: 1, value: 1234.5 }
const wrappers: VueWrapper[] = []
afterEach(() => wrappers.splice(0).forEach((wrapper) => wrapper.unmount()))

describe.each(['antdv', 'element-plus'] as const)('%s click-to-edit display', (preset) => {
  it('keeps field formatting, VNode enum labels and column alignment and ellipsis', () => {
    const columns: ColumnType<Row>[] = [
      {
        key: 'money',
        dataIndex: 'value',
        valueType: 'money',
        fieldProps: { currency: 'USD' },
        align: 'right',
      },
      {
        key: 'label',
        dataIndex: 'value',
        valueType: 'tag',
        valueEnum: new Map([[row.value, { text: h('strong', 'Ready'), status: 'success' }]]),
        align: 'center',
        ellipsis: { showTitle: false },
      },
      { key: 'percent', dataIndex: 'value', valueType: 'progress' },
      { key: 'registry', dataIndex: 'value', valueType: 'business' },
      { key: 'slot', dataIndex: 'value', valueType: 'business' },
    ]
    const business = vi.fn(() => h('em', 'Business value'))
    const edit = {
      trigger: 'click' as const,
      renderEditor: () => undefined,
      canEditCell: () => true,
    }
    const wrapper = mount(VTable<Row>, {
      props: {
        columns,
        rowKey: 'id',
        dataSource: [row],
        pagination: false,
        renderers: { business },
      },
      slots: {
        bodyCell: (cell: TableBodyCellSlotProps<Row>) =>
          h(
            VTableEditCell<Row>,
            { cell, edit, editIcon: false },
            cell.column.key === 'slot' ? { default: () => h('i', 'Slot value') } : undefined,
          ),
      },
      global: {
        plugins: [
          createVTableGuild({ themePreset: preset, locale: 'en-US', cssMode: 'tailwind4' }),
        ],
      },
    })
    wrappers.push(wrapper)
    const cells = wrapper.findAll('tbody td')
    const money = cells[0].get('button')
    expect(money.text()).toBe('$1,234.50')
    expect(cells[0].classes()).toContain('text-right')
    expect(money.classes()).toContain('[text-align:inherit]')
    expect(money.get('span').classes()).not.toContain('whitespace-nowrap')
    const label = cells[1].get('button')
    expect(cells[1].classes()).toContain('text-center')
    expect(label.get('[data-vtg-field="tag"][data-status="success"] strong').text()).toBe('Ready')
    expect(label.get('span').classes()).toContain('text-ellipsis')
    expect(cells[2].get('button [role="progressbar"]').attributes('aria-valuenow')).toBe('100')
    expect(cells[3].get('button em').text()).toBe('Business value')
    expect(cells[4].get('button i').text()).toBe('Slot value')
    expect(business).toHaveBeenCalledTimes(1)
  })

  it.each(['stable', 'flow'] as const)(
    'focuses the editor when the display slot contains an input in %s layout',
    async (layout) => {
      const column: ColumnType<Row> = { dataIndex: 'value', editor: {} }
      const edit = useTableEditable<Row>({
        rowKey: 'id',
        columns: [column],
        trigger: 'click',
        layout,
        controls: { text: () => h('input', { 'aria-label': 'Editor' }) },
      })
      const wrapper = mount(VTableEditCell<Row>, {
        attachTo: document.body,
        props: { edit, cell: { record: row, column, index: 0, text: row.value } },
        slots: { default: () => h('input', { readonly: true, value: row.value }) },
        global: { plugins: [createVTableGuild({ themePreset: preset })] },
      })
      wrappers.push(wrapper)

      await wrapper.get('button').trigger('click')
      await flushPromises()
      expect(wrapper.find('[aria-hidden="true"] input[readonly]').exists()).toBe(
        layout === 'stable',
      )
      expect(document.activeElement).toBe(wrapper.get('input[aria-label="Editor"]').element)
    },
  )

  it('applies local ui to the control and its validation message', async () => {
    const column: ColumnType<Row> = {
      dataIndex: 'value',
      editor: { validate: () => 'Invalid value' },
    }
    const edit = useTableEditable<Row>({
      rowKey: 'id',
      columns: [column],
      trigger: 'click',
      controls: { text: () => h('input') },
      ui: { editControl: 'shared-control', editError: 'shared-error' },
    })
    const cell = { record: row, column, index: 0, text: row.value }
    await edit.startCell(row, column)
    const wrapper = mount(VTableEditCell<Row>, {
      props: { edit, cell, ui: { editControl: 'local-control', editError: 'local-error' } },
      global: { plugins: [createVTableGuild({ themePreset: preset })] },
    })
    wrappers.push(wrapper)
    expect(wrapper.find('.local-control input').exists()).toBe(true)
    edit.getCell(cell)!.onChange(10)
    await edit.commitCell(row.id, column)
    await nextTick()
    expect(wrapper.get('.local-error[role="alert"]').text()).toBe('Invalid value')
    expect(wrapper.find('.shared-control, .shared-error').exists()).toBe(false)
  })

  it.each(['editable', 'readonly', 'disabled'] as const)(
    'keeps errors and cancellation reachable when %s changes during editing',
    async (condition) => {
      const record = { id: 1, name: 'Before', code: 'A' }
      type RecordRow = typeof record
      const allowEmpty = ref(false)
      const columns: ColumnType<RecordRow>[] = [
        {
          dataIndex: 'name',
          editor: {
            [condition]: ({ value }: { value: unknown }) => {
              const allowed = allowEmpty.value || Boolean(value)
              return condition === 'editable' ? allowed : !allowed
            },
            validate: (value) => (value ? undefined : 'Name is required'),
          },
        },
        { dataIndex: 'code', editor: {} },
      ]
      const onSave = vi.fn()
      const edit = useTableEditable<RecordRow>({
        trigger: 'click',
        rowKey: 'id',
        columns,
        onSave,
        controls: {
          text: (field) =>
            h('input', {
              value: field.value,
              disabled: field.disabled,
              onInput: (event: Event) => field.onChange((event.target as HTMLInputElement).value),
            }),
        },
      })
      const wrapper = mount(VTable<RecordRow>, {
        attachTo: document.body,
        props: { columns, rowKey: 'id', dataSource: [record], pagination: false },
        slots: {
          bodyCell: (cell: TableBodyCellSlotProps<RecordRow>) =>
            edit.getCell(cell) || edit.canEditCell(cell)
              ? h(VTableEditCell<RecordRow>, { edit, cell })
              : undefined,
        },
        global: { plugins: [createVTableGuild({ themePreset: preset, locale: 'en-US' })] },
      })
      wrappers.push(wrapper)
      const [name, code] = wrapper.findAll('tbody td')

      await name.get('button').trigger('click')
      await name.get('input').setValue('')
      expect(name.get('input').element.disabled).toBe(true)
      edit.getCell({ record, column: columns[0] })!.onChange('Forbidden')
      expect(edit.getDraft(1)?.name).toBe('')
      await code.get('button').trigger('click')
      await vi.waitFor(() =>
        expect(edit.errors.value.get(1)?.fields?.name).toBe('Name is required'),
      )
      await nextTick()
      expect(name.get('[role="alert"]').text()).toBe('Name is required')
      const cancel = name.get('button')
      expect(cancel.text()).toBe('Cancel editing')
      cancel.element.focus()
      expect(document.activeElement).toBe(cancel.element)
      await cancel.trigger('click')
      await flushPromises()
      expect(edit.isEditing(1)).toBe(false)
      expect(name.get('button').text()).toBe('Before')
      expect(onSave).not.toHaveBeenCalled()

      await name.get('button').trigger('click')
      await name.get('input').setValue('')
      allowEmpty.value = true
      await nextTick()
      expect(name.get('input').element.disabled).toBe(false)
      await name.get('input').setValue('Corrected')
      await code.get('button').trigger('click')
      await flushPromises()
      expect(onSave).toHaveBeenCalledOnce()
      expect(onSave.mock.calls[0][0]).toMatchObject({ name: 'Corrected' })
      expect(code.find('input').exists()).toBe(true)
    },
  )
})
