import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createVTableGuild } from '@vtable-guild/core'
import { useTableEditable } from '../composables/useTableEditable'
import { createAntdvTableControls, createElementPlusTableControls } from '../controls'
import type { TableColumnsType, TableBodyCellSlotProps } from '../types'
import VTable from './VTable.vue'
import VTableEditCell from './VTableEditCell.vue'

const wrappers: VueWrapper[] = []
afterEach(() => wrappers.splice(0).forEach((wrapper) => wrapper.unmount()))
interface Row {
  id: number
  name: string
  code: string
}
describe.each(['antdv', 'element-plus'] as const)('%s editable cell bridge', (preset) => {
  it.each([false, true])(
    'keeps host input mounted through updates and retains readonly fallback, virtual=%s',
    async (virtual) => {
      const source = ref<Row[]>([{ id: 1, name: 'Before', code: 'Readonly' }])
      const columns: TableColumnsType<Row> = [
        {
          dataIndex: 'name',
          title: 'Name',
          width: 180,
          editor: { validate: (value) => (value ? undefined : 'Required') },
        },
        { dataIndex: 'code', title: 'Code', editor: { readonly: true } },
      ]
      let edit!: ReturnType<typeof useTableEditable<Row>>
      const App = defineComponent({
        setup() {
          edit = useTableEditable<Row>({
            rowKey: 'id',
            columns,
            dataSource: source,
            controls: {
              text: (field) =>
                h('input', {
                  value: field.value,
                  'aria-label': field.name,
                  onInput: (event: Event) =>
                    field.onChange((event.target as HTMLInputElement).value),
                }),
            },
          })
          edit.start(source.value[0])
          return () =>
            h(
              VTable<Row>,
              {
                rowKey: 'id',
                columns,
                dataSource: edit.records.value,
                virtual,
                scroll: { y: 200 },
              },
              {
                bodyCell: (cell: TableBodyCellSlotProps<Row>) =>
                  edit.getCell(cell) ? h(VTableEditCell<Row>, { edit, cell }) : undefined,
              },
            )
        },
      })
      const wrapper = mount(App, {
        global: { plugins: [createVTableGuild({ themePreset: preset, cssMode: 'tailwind4' })] },
      })
      wrappers.push(wrapper)
      const original = wrapper.get('input').element
      await wrapper.get('input').setValue('Changed')
      expect(wrapper.get('input').element).toBe(original)
      expect(edit.getDraft(1)?.name).toBe('Changed')
      expect(wrapper.text()).toContain('Readonly')
      expect(source.value[0].name).toBe('Before')
      await wrapper.get('input').setValue('')
      await edit.save(1)
      expect(wrapper.get('[role="alert"]').text()).toBe('Required')
      expect(wrapper.get('input').element).toBe(original)
      await edit.cancel(1)
      expect(wrapper.find('input').exists()).toBe(false)
      expect(wrapper.text()).toContain('Before')
    },
  )

  it('keeps legacy VTableEditCell bridge working when edit only provides renderEditor', () => {
    const renderEditor = vi.fn(() => h('span', { class: 'legacy-editor' }, 'Legacy'))
    const wrapper = mount(VTableEditCell, {
      props: {
        edit: { renderEditor },
        cell: {
          record: { id: 1, name: 'Before', code: 'C1' },
          column: { dataIndex: 'name' },
          text: 'Before',
          index: 0,
        },
      },
      global: { plugins: [createVTableGuild({ themePreset: preset, cssMode: 'tailwind4' })] },
    })
    wrappers.push(wrapper)
    expect(renderEditor).toHaveBeenCalledOnce()
    expect(wrapper.get('.legacy-editor').text()).toBe('Legacy')
  })

  it.each(['select', 'close before change', 'dismiss', 'multiple'] as const)(
    'opens Select once and finishes the edit on %s',
    async (action) => {
      const multiple = action === 'multiple'
      const element = preset === 'element-plus'
      const modelEvent = element ? 'update:modelValue' : 'update:value'
      const visibleEvent = element ? 'visible-change' : 'dropdownVisibleChange'
      const opens: boolean[] = []
      const HostSelect = defineComponent({
        props: { automaticDropdown: Boolean, defaultOpen: Boolean },
        emits: [modelEvent, visibleEvent, 'change'],
        setup(props) {
          opens.push(element ? props.automaticDropdown : props.defaultOpen)
          return () => h('input')
        },
      })
      const create = element ? createElementPlusTableControls : createAntdvTableControls
      const noop = defineComponent({ render: () => null })
      const controls = create({
        Select: HostSelect,
        Option: noop,
        DatePicker: noop,
        InputNumber: noop,
        Input: noop,
      })
      const row = { id: 1, name: multiple ? ['Before'] : 'Before' }
      const column: TableColumnsType<typeof row>[number] = {
        dataIndex: 'name',
        valueEnum: { Before: 'Before', After: 'After' },
        editor: {
          fieldProps: multiple ? (element ? { multiple: true } : { mode: 'multiple' }) : {},
        },
      }
      const onSave = vi.fn((draft: typeof row) => draft)
      const onCancel = vi.fn()
      const remount = ref(0)
      const edit = useTableEditable({
        rowKey: 'id',
        columns: [column],
        controls,
        trigger: 'click',
        onSave,
        onCancel,
      })
      const wrapper = mount(
        defineComponent({
          setup: () => () =>
            h('div', { key: remount.value }, [
              edit.renderEditor({
                record: row,
                column,
                text: row.name,
                value: row.name,
                index: 0,
                renderIndex: 0,
              }),
            ]),
        }),
        { attachTo: document.body },
      )
      wrappers.push(wrapper)

      await edit.startCell(row, column)
      await nextTick()
      expect(opens).toEqual([true])
      expect(document.activeElement).toBe(wrapper.get('input').element)
      wrapper.getComponent(HostSelect).vm.$emit(visibleEvent, false)
      remount.value++
      await nextTick()
      await new Promise((resolve) => setTimeout(resolve, 0))
      expect(opens).toEqual([true, false])
      expect(edit.isEditing(1)).toBe(true)

      const select = wrapper.getComponent(HostSelect)
      const next = multiple ? ['string:After'] : 'string:After'
      select.vm.$emit(visibleEvent, true)
      if (action === 'dismiss') {
        select.vm.$emit(visibleEvent, false)
        select.vm.$emit(visibleEvent, true)
        await new Promise((resolve) => setTimeout(resolve, 0))
        expect(edit.isEditing(1)).toBe(true)
        select.vm.$emit(visibleEvent, false)
        await vi.waitFor(() => expect(edit.isEditing(1)).toBe(false))
        expect(edit.activeCells.value.size).toBe(0)
        expect(onCancel).toHaveBeenCalledOnce()
        expect(onSave).not.toHaveBeenCalled()
        return
      }
      if (action === 'close before change') {
        select.vm.$emit(visibleEvent, false)
        await nextTick()
      }
      select.vm.$emit(modelEvent, next)
      select.vm.$emit('change', next)
      if (multiple) {
        await nextTick()
        expect(onSave).not.toHaveBeenCalled()
        expect(edit.activeCells.value.has(1)).toBe(true)
        select.vm.$emit(visibleEvent, false)
        select.vm.$emit(visibleEvent, true)
        await new Promise((resolve) => setTimeout(resolve, 0))
        expect(onSave).not.toHaveBeenCalled()
      }
      select.vm.$emit(visibleEvent, false)
      select.vm.$emit(visibleEvent, false)
      await wrapper.get('input').trigger('focusout')
      await vi.waitFor(() => expect(onSave).toHaveBeenCalledOnce())
      expect(onCancel).not.toHaveBeenCalled()
      expect(onSave.mock.calls[0][0].name).toEqual(multiple ? ['After'] : 'After')
      expect(edit.activeCells.value.size).toBe(0)
    },
  )

  it('supports click-to-edit trigger, single-shot focus, Enter/Esc focus restoration, save errors and ellipsis tooltip', async () => {
    const source = ref<Row[]>([
      { id: 1, name: 'Before', code: 'very-long-email-address-that-overflows@example.com' },
    ])
    const canEdit = ref(true)
    let failNextSave = false
    const saveSpy = vi.fn(async (draft: Row) => {
      if (failNextSave) throw new Error('Duplicate name')
      return draft
    })
    const columns: TableColumnsType<Row> = [
      {
        key: 'name',
        dataIndex: 'name',
        title: 'Name',
        width: 180,
        editor: {
          editable: () => canEdit.value,
          validate: (value) => (String(value ?? '').trim() ? undefined : 'Name required'),
        },
      },
      {
        key: 'code',
        dataIndex: 'code',
        title: 'Email',
        width: 140,
        ellipsis: true,
        editor: { editable: () => canEdit.value },
      },
    ]

    const HostInput = defineComponent({
      props: {
        value: String,
        modelValue: String,
        disabled: Boolean,
      },
      emits: ['update:value', 'update:modelValue', 'pressEnter', 'keydown'],
      setup(props, { emit, attrs }) {
        return () =>
          h('input', {
            ...attrs,
            value: preset === 'element-plus' ? props.modelValue : props.value,
            disabled: props.disabled,
            onInput: (event: Event) => {
              const next = (event.target as HTMLInputElement).value
              emit(preset === 'element-plus' ? 'update:modelValue' : 'update:value', next)
            },
            onKeydown: (event: KeyboardEvent) => {
              if (preset === 'antdv' && event.key === 'Enter') {
                emit('pressEnter', event)
              }
              emit('keydown', event)
            },
          })
      },
    })
    const noop = defineComponent({ render: () => null })
    const hostControls = (
      preset === 'element-plus' ? createElementPlusTableControls : createAntdvTableControls
    )({
      Input: HostInput,
      Select: noop,
      Option: noop,
      InputNumber: HostInput,
      DatePicker: noop,
      RangePicker: noop,
      TimePicker: noop,
    })

    let edit!: ReturnType<typeof useTableEditable<Row>>
    const App = defineComponent({
      setup() {
        edit = useTableEditable<Row>({
          rowKey: 'id',
          trigger: 'click',
          mode: 'multiple',
          columns,
          dataSource: source,
          controls: hostControls,
          onChange: (records) => {
            source.value = records
          },
          onSave: saveSpy,
        })
        return () =>
          h(
            VTable<Row>,
            {
              rowKey: 'id',
              columns,
              dataSource: edit.records.value,
              pagination: false,
            },
            {
              bodyCell: (cell: TableBodyCellSlotProps<Row>) =>
                edit.getCell(cell) || edit.canEditCell(cell)
                  ? h(VTableEditCell<Row>, { edit, cell, emptyText: '—' })
                  : undefined,
            },
          )
      },
    })

    const wrapper = mount(App, {
      attachTo: document.body,
      global: { plugins: [createVTableGuild({ themePreset: preset, cssMode: 'tailwind4' })] },
    })
    wrappers.push(wrapper)

    // Ellipsis tooltip opens when the inner trigger value overflows.
    const triggers = wrapper.findAll('button[type="button"]')
    expect(triggers).toHaveLength(2)
    const emailValue = triggers[1].get('span').element as HTMLElement
    Object.defineProperty(emailValue, 'scrollWidth', { configurable: true, value: 240 })
    Object.defineProperty(emailValue, 'clientWidth', { configurable: true, value: 80 })
    await triggers[1].get('span').trigger('mouseenter')
    await nextTick()
    expect(document.body.textContent).toContain(
      'very-long-email-address-that-overflows@example.com',
    )
    await triggers[1].get('span').trigger('mouseleave')

    // Click to enter edit -> input receives focus.
    await triggers[0].trigger('click')
    await nextTick()
    await nextTick()
    const input = wrapper.get('input')
    expect(document.activeElement).toBe(input.element)

    // Escape cancels and restores focus to the trigger button.
    await input.setValue('Draft')
    await input.trigger('keydown', { key: 'Escape' })
    await nextTick()
    await nextTick()
    expect(wrapper.find('input').exists()).toBe(false)
    expect(source.value[0].name).toBe('Before')
    expect(document.activeElement).toBe(wrapper.findAll('button[type="button"]')[0].element)

    // Click again, trigger row-level save failure -> stays open and displays error.
    await wrapper.findAll('button[type="button"]')[0].trigger('click')
    await nextTick()
    await nextTick()
    failNextSave = true
    await wrapper.get('input').setValue('Taken')
    await wrapper.get('input').trigger('keydown', { key: 'Enter' })
    await nextTick()
    await nextTick()
    expect(wrapper.get('[role="alert"]').text()).toBe('Duplicate name')
    expect(wrapper.find('input').exists()).toBe(true)

    // Suppress Enter's native action so it cannot click the trigger after focus is restored.
    failNextSave = false
    await wrapper.get('input').setValue('Updated')
    const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
    wrapper.get('input').element.dispatchEvent(enter)
    expect(enter.defaultPrevented).toBe(true)
    await flushPromises()
    expect(wrapper.find('input').exists()).toBe(false)
    expect(source.value[0].name).toBe('Updated')
    expect(document.activeElement).toBe(wrapper.findAll('button[type="button"]')[0].element)

    // Revoking permission hides trigger buttons.
    canEdit.value = false
    await nextTick()
    expect(wrapper.findAll('button[type="button"]')).toHaveLength(0)
  })
})
