import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { DatePicker, Input, InputNumber, Select } from 'ant-design-vue'
import {
  createAntdvTableControls,
  createVTableGuild,
  useTableEditable,
  VTable,
  VTableEditCell,
  type TableBodyCellSlotProps,
  type TableColumnEditor,
  type TableColumnsType,
} from '@vtable-guild/vtable-guild'

const controls = createAntdvTableControls({
  DatePicker,
  RangePicker: DatePicker.RangePicker,
  Input,
  InputNumber,
  Select,
})

type Row = { id: number; range: string[]; name: string }
const wrappers: VueWrapper[] = []
afterEach(() => {
  wrappers.splice(0).forEach((wrapper) => wrapper.unmount())
  vi.unstubAllEnvs()
})

async function openPicker(withTime = false, editor: TableColumnEditor<Row> = {}) {
  // vc-picker's test-mode elementsContains() classifies every mousedown as an outside click.
  vi.stubEnv('NODE_ENV', 'development')
  const suffix = withTime ? ' 00:00:00' : ''
  const source = ref([
    { id: 1, range: ['2026-11-01' + suffix, '2026-11-15' + suffix], name: 'Alice' },
  ])
  const columns: TableColumnsType<Row> = [
    {
      title: 'Range',
      dataIndex: 'range',
      valueType: withTime ? 'dateTimeRange' : 'dateRange',
      editor,
    },
    { title: 'Name', dataIndex: 'name', editor: {} },
  ]
  const onSave = vi.fn((draft: Row) => draft)
  const onCancel = vi.fn()
  const edit = useTableEditable({
    rowKey: 'id',
    trigger: 'click',
    columns,
    dataSource: source,
    controls,
    onSave,
    onCancel,
    onChange: (rows) => {
      source.value = rows
    },
  })
  const wrapper = mount(
    defineComponent({
      setup: () => () =>
        h('div', [
          h(
            VTable<Row>,
            { columns, rowKey: 'id', dataSource: edit.records.value, pagination: false },
            {
              bodyCell: (cell: TableBodyCellSlotProps<Row>) =>
                h(VTableEditCell<Row>, { edit, cell }),
            },
          ),
          h('input', { class: 'outside' }),
        ]),
    }),
    { attachTo: document.body, global: { plugins: [createVTableGuild()] } },
  )
  wrappers.push(wrapper)
  await wrapper.get('button[title$="Range"]').trigger('click')
  await flushPromises()
  const [start, end] = wrapper.findAll<HTMLInputElement>('.ant-picker input')
  expect(document.activeElement).toBe(start.element)
  return { wrapper, start, end, onSave, onCancel, source, edit }
}

async function moveFocus(target: HTMLElement) {
  target.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
  // In a browser Vue flushes the host's outside-mousedown listener before the focus transfer.
  await nextTick()
  target.focus()
}

describe('native Ant Design Vue RangePicker in a click-to-edit cell', () => {
  it.each(['focus', 'mousedown'] as const)(
    'saves a manually typed date on external %s',
    async (action) => {
      const { wrapper, start, source, onSave, onCancel, edit } = await openPicker()
      await start.setValue('2026-11-02')
      const outside = wrapper.get<HTMLInputElement>('.outside').element
      if (action === 'mousedown') await moveFocus(outside)
      else outside.focus()
      await vi.waitFor(() => expect(onSave).toHaveBeenCalledOnce())
      expect(onCancel).not.toHaveBeenCalled()
      expect(source.value[0].range).toEqual(['2026-11-02', '2026-11-15'])
      expect(edit.activeCells.value.size).toBe(0)
    },
  )

  it('saves the typed date once when switching directly to another editable cell', async () => {
    const { wrapper, start, source, onSave, onCancel, edit } = await openPicker()
    await start.setValue('2026-11-02')
    const target = wrapper.get<HTMLButtonElement>('button[title$="Name"]').element
    await moveFocus(target)
    target.click()
    await vi.waitFor(() => expect(edit.activeCells.value.get(1)?.name).toBe('name'))
    expect(source.value[0].range).toEqual(['2026-11-02', '2026-11-15'])
    expect(onSave).toHaveBeenCalledOnce()
    expect(onCancel).not.toHaveBeenCalled()
  })

  it('closes the calendar after a validation failure and saves the corrected date', async () => {
    const { wrapper, start, source, onSave, edit } = await openPicker(false, {
      validate: (value) =>
        Array.isArray(value) && value[0] === '2026-11-02' ? 'Unavailable' : undefined,
    })
    const outside = wrapper.get<HTMLInputElement>('.outside').element
    await start.setValue('2026-11-02')
    await moveFocus(outside)
    await vi.waitFor(() => expect(wrapper.get('[role="alert"]').text()).toBe('Unavailable'))
    expect(edit.getDraft(1)?.range).toEqual(['2026-11-02', '2026-11-15'])
    expect(onSave).not.toHaveBeenCalled()
    await vi.waitFor(() => {
      const popup = document.querySelector<HTMLElement>('.ant-picker-dropdown')
      expect(!popup || getComputedStyle(popup).display === 'none').toBe(true)
    })
    await start.trigger('mousedown')
    start.element.focus()
    await start.setValue('2026-11-03')
    // The picker releases its pointer-focus guard on the next animation frame.
    await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()))
    await moveFocus(outside)
    await vi.waitFor(() => expect(onSave).toHaveBeenCalledOnce())
    expect(source.value[0].range).toEqual(['2026-11-03', '2026-11-15'])
  })

  it.each([false, true])(
    'saves the completed calendar selection once, withTime=%s',
    async (withTime) => {
      const { start, end, source, onSave, onCancel, edit } = await openPicker(withTime)
      // Mark the start field active, just as a pointer interaction in the range input does.
      await start.trigger('mousedown')
      async function clickPanel(selector: string) {
        const el = await vi.waitFor(() => {
          const target = document.body.querySelector<HTMLElement>(
            '.ant-picker-panel-container ' + selector,
          )
          expect(target, selector).toBeTruthy()
          return target!
        })
        el.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true }))
        el.click()
        await flushPromises()
      }
      await clickPanel('[title="2026-11-02"]')
      if (withTime) await clickPanel('.ant-picker-ok button')
      await vi.waitFor(() => expect(document.activeElement).toBe(end.element))
      expect(onSave).not.toHaveBeenCalled()
      await clickPanel('[title="2026-11-17"]')
      if (withTime) {
        expect(onSave).not.toHaveBeenCalled()
        await clickPanel('.ant-picker-ok button')
      }
      await vi.waitFor(() => expect(onSave).toHaveBeenCalledOnce())
      const suffix = withTime ? ' 00:00:00' : ''
      expect(source.value[0].range).toEqual(['2026-11-02' + suffix, '2026-11-17' + suffix])
      expect(onCancel).not.toHaveBeenCalled()
      expect(edit.activeCells.value.size).toBe(0)
    },
  )

  it('discards a typed date dismissed with Escape', async () => {
    const { start, source, onSave, onCancel, edit } = await openPicker()
    await start.setValue('2026-11-02')
    await start.trigger('keydown', { key: 'Escape', which: 27 })
    await vi.waitFor(() => expect(edit.activeCells.value.size).toBe(0))
    expect(onCancel).toHaveBeenCalledOnce()
    expect(onSave).not.toHaveBeenCalled()
    expect(source.value[0].range).toEqual(['2026-11-01', '2026-11-15'])
  })
})
