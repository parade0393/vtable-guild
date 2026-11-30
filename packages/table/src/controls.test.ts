import { describe, expect, it, vi } from 'vitest'
import { defineComponent, type VNode } from 'vue'
import { createAntdvTableControls, createElementPlusTableControls } from './controls'
import type { TableControlContext } from './types/controls'
import { TABLE_QUERY_FORM_ADAPTER } from './types/controls'

const Host = defineComponent({ render: () => null })
const host = {
  Input: Host,
  Select: Host,
  Option: Host,
  InputNumber: Host,
  DatePicker: Host,
  RangePicker: Host,
  TimePicker: Host,
}
function context(extra: Partial<TableControlContext> = {}): TableControlContext {
  return {
    value: undefined,
    onChange: vi.fn(),
    options: [],
    fieldProps: {},
    disabled: false,
    readonly: false,
    loading: false,
    mode: 'query',
    ...extra,
  }
}
describe.each([false, true])('host control adapter, element=%s', (element) => {
  const create = element ? createElementPlusTableControls : createAntdvTableControls
  const controls = create(host)
  const model = element ? 'modelValue' : 'value'
  const event = element ? 'onUpdate:modelValue' : 'onUpdate:value'
  it('advertises a complete native form adapter without changing the renderer keys', () => {
    expect(create({ ...host, Form: Host })[TABLE_QUERY_FORM_ADAPTER]).toBeUndefined()
    expect(create({ ...host, FormItem: Host })[TABLE_QUERY_FORM_ADAPTER]).toBeUndefined()

    const withoutButton = create({ ...host, Form: Host, FormItem: Host })
    expect(withoutButton[TABLE_QUERY_FORM_ADAPTER]).toMatchObject({
      kind: element ? 'element-plus' : 'antdv',
      Form: Host,
      FormItem: Host,
    })
    expect(withoutButton[TABLE_QUERY_FORM_ADAPTER]?.Button).toBeUndefined()

    const withForm = create({ ...host, Form: Host, FormItem: Host, Button: Host })
    expect({ ...withForm }[TABLE_QUERY_FORM_ADAPTER]).toEqual({
      kind: element ? 'element-plus' : 'antdv',
      Form: Host,
      FormItem: Host,
      Button: Host,
    })
    expect(Object.keys(withForm)).toEqual(Object.keys(controls))
    expect(Object.isFrozen(withForm[TABLE_QUERY_FORM_ADAPTER])).toBe(true)
  })

  it('preserves string/number/boolean identity and clear values through Select', () => {
    const onChange = vi.fn()
    const ctx = context({
      value: [1, '1', false],
      onChange,
      options: [
        { value: 1, label: 'One' },
        { value: '1', label: 'String one' },
        { value: false, label: 'No' },
      ],
    })
    const vnode = controls.select(ctx) as VNode
    expect(vnode.props?.[model]).toEqual(['number:1', 'string:1', 'boolean:false'])
    vnode.props?.[event](['boolean:false', 'string:1'])
    expect(onChange).toHaveBeenLastCalledWith([false, '1'])
    vnode.props?.[event](undefined)
    expect(onChange).toHaveBeenLastCalledWith(undefined)
  })
  it('keeps remote search, readonly/error state and the model binding under protocol control', () => {
    const search = vi.fn()
    const ctx = context({
      value: 0,
      readonly: true,
      error: 'required',
      onSearch: search,
      name: 'state',
      fieldProps: { [model]: 'overridden' },
    })
    const vnode = controls.select(ctx) as VNode
    expect(vnode.props?.[model]).toBe('number:0')
    expect(vnode.props?.disabled).toBe(true)
    expect(vnode.props?.['aria-invalid']).toBe(true)
    expect(vnode.props?.[element ? 'remoteMethod' : 'onSearch']).toBe(search)
  })
  it('wires range and datetime values while allowing explicit host valueFormat', () => {
    const vnode = controls.dateTimeRange(
      context({ value: ['2026-01-01', '2026-01-02'], id: 'query-dates', name: 'dates' }),
    ) as VNode
    expect(vnode.props?.valueFormat).toBe('YYYY-MM-DD HH:mm:ss')
    expect(vnode.props?.[element ? 'type' : 'showTime']).toBe(element ? 'datetimerange' : true)
    expect(vnode.props?.id).toEqual(element ? ['query-dates', 'query-dates-end'] : 'query-dates')
    expect(vnode.props?.name).toEqual(element ? ['dates', 'dates-end'] : 'dates')
    expect(
      (controls.date(context({ fieldProps: { valueFormat: undefined } })) as VNode).props
        ?.valueFormat,
    ).toBeUndefined()
  })

  it('keeps only an uncontrolled Ant date range open while its external blur is pending', () => {
    const cellEdit = {
      autoOpen: true,
      closingPopup: true,
      commit: vi.fn(),
      cancel: vi.fn(),
      setPopupOpen: vi.fn(),
    }
    const render = (fieldProps: Record<string, unknown>) =>
      (controls.dateRange(context({ mode: 'edit', fieldProps, cellEdit })) as VNode).props!
    expect(render({ open: undefined }).open).toBe(element ? undefined : true)
    expect(render({ open: false }).open).toBe(false)
    expect(render({ open: true }).open).toBe(true)
    expect(render({ defaultOpen: false }).defaultOpen).toBe(false)
    cellEdit.closingPopup = false
    expect(render({ defaultOpen: false }).open).toBeUndefined()
  })

  it('anchors native select and date popups inside LightFilter', () => {
    const panel = document.createElement('div')
    const getPopupContainer = () => panel
    const grouped = context({ lightFilter: { grouped: true, getPopupContainer } })
    const open = element ? 'automaticDropdown' : 'defaultOpen'
    const container = element ? 'appendTo' : 'getPopupContainer'
    const expectedContainer = element ? panel : getPopupContainer

    expect((controls.select(grouped) as VNode).props?.[container]).toBe(expectedContainer)
    expect((controls.dateRange(grouped) as VNode).props?.[container]).toBe(expectedContainer)
    expect((controls.select(grouped) as VNode).props?.[open]).toBe(false)
    const standalone = context({ lightFilter: { grouped: false, getPopupContainer } })
    expect((controls.dateRange(standalone) as VNode).props?.[open]).toBe(true)
  })

  it('keeps multivalue selections open while closing standalone single selections', () => {
    const policy = controls.select.lightFilter
    expect(policy?.submitOnChange).toBe(true)
    expect(controls.enum).toBe(controls.select)
    const closeOnChange = policy?.closeOnChange
    expect(typeof closeOnChange).toBe('function')
    if (typeof closeOnChange !== 'function') throw new Error('Missing select close policy')

    const multivalue = element ? [{ multiple: true }] : [{ mode: 'multiple' }, { mode: 'tags' }]
    for (const fieldProps of multivalue) {
      expect(closeOnChange(context({ fieldProps }))).toBe(false)
    }
    expect(closeOnChange(context())).toBe(true)
  })

  it.each(['time', 'dateTime', 'dateTimeRange'] as const)(
    'stages %s updates for explicit LightFilter confirmation',
    (valueType) => {
      const onChange = vi.fn()
      const value = valueType === 'dateTimeRange' ? ['start', 'end'] : 'selected'
      const renderer = controls[valueType]
      const vnode = renderer(context({ onChange })) as VNode

      expect(renderer.lightFilter?.submitOnChange).not.toBe(true)
      vnode.props?.[event](value)
      expect(onChange).toHaveBeenCalledExactlyOnceWith(value)
    },
  )

  it.each(['date', 'dateRange'] as const)(
    'retains immediate standalone LightFilter submission for %s',
    (valueType) => {
      expect(controls[valueType].lightFilter).toMatchObject({
        submitOnChange: true,
        closeOnChange: true,
      })
    },
  )

  it('exposes cellEdit commit policies and wires inline Enter/Escape without overwriting user handlers', () => {
    expect(controls.text.cellEdit?.commitOn).toBe('blur')
    expect(controls.digit.cellEdit?.commitOn).toBe('blur')
    expect(controls.money.cellEdit?.commitOn).toBe('blur')
    const selectPolicy = controls.select.cellEdit?.commitOn
    expect(typeof selectPolicy).toBe('function')
    if (typeof selectPolicy !== 'function') throw new Error('Missing select cellEdit policy')
    expect(selectPolicy(context())).toBe('change')
    expect(
      selectPolicy(context({ fieldProps: element ? { multiple: true } : { mode: 'multiple' } })),
    ).toBe('popup-close')

    const commit = vi.fn()
    const cancel = vi.fn()
    const userKeydown = vi.fn()
    const userPressEnter = vi.fn()
    const vnode = controls.text(
      context({
        mode: 'edit',
        fieldProps: { onKeydown: userKeydown, onPressEnter: userPressEnter },
        cellEdit: { commit, cancel, setPopupOpen: vi.fn() },
      }),
    ) as VNode

    const esc = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true })
    vnode.props?.onKeydown(esc)
    expect(userKeydown).toHaveBeenCalledOnce()
    expect(cancel).toHaveBeenCalledOnce()

    const enter = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true })
    if (element) {
      vnode.props?.onKeydown(enter)
    } else {
      vnode.props?.onPressEnter(enter)
      expect(userPressEnter).toHaveBeenCalledOnce()
    }
    expect(commit).toHaveBeenCalledWith('explicit')
  })

  it('breaks the line on Enter in the multi-line control and commits on Ctrl/Cmd+Enter', () => {
    const TextArea = defineComponent({ render: () => null })
    const { textarea } = create({ ...host, TextArea })
    expect(textarea.fill).toBe(true)
    expect(textarea.cellEdit?.commitOn).toBe('blur')

    const commit = vi.fn()
    const cancel = vi.fn()
    const userKeydown = vi.fn()
    const vnode = textarea(
      context({
        mode: 'edit',
        fieldProps: { onKeydown: userKeydown },
        cellEdit: { commit, cancel, setPopupOpen: vi.fn() },
      }),
    ) as VNode
    expect(vnode.type).toBe(TextArea)
    expect(vnode.props?.type).toBeUndefined()
    expect(vnode.props?.autocomplete).toBe('off')
    // Ant Design Vue would commit a text input from onPressEnter.
    expect(vnode.props?.onPressEnter).toBeUndefined()

    const enter = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true })
    vnode.props?.onKeydown(enter)
    expect(enter.defaultPrevented).toBe(false)
    expect(commit).not.toHaveBeenCalled()

    for (const modifier of ['ctrlKey', 'metaKey'] as const) {
      const submit = new KeyboardEvent('keydown', {
        key: 'Enter',
        cancelable: true,
        [modifier]: true,
      })
      vnode.props?.onKeydown(submit)
      expect(submit.defaultPrevented).toBe(true)
    }
    expect(commit.mock.calls).toEqual([['explicit'], ['explicit']])

    vnode.props?.onKeydown(new KeyboardEvent('keydown', { key: 'Escape', cancelable: true }))
    expect(cancel).toHaveBeenCalledOnce()
    expect(userKeydown).toHaveBeenCalledTimes(4)
  })

  it('keeps the multi-line control one row tall while editing unless fieldProps say otherwise', () => {
    const { textarea } = create({ ...host, TextArea: Host })
    expect((textarea(context({ mode: 'edit' })) as VNode).props?.rows).toBe(1)
    expect(
      (textarea(context({ mode: 'edit', fieldProps: { rows: 3 } })) as VNode).props?.rows,
    ).toBe(3)
    // A query form keeps the host default.
    expect((textarea(context()) as VNode).props?.rows).toBeUndefined()
  })

  it('resolves the multi-line control from the host input when TextArea is not passed', () => {
    if (element) {
      const vnode = controls.textarea(context()) as VNode
      expect(vnode.type).toBe(Host)
      expect(vnode.props?.type).toBe('textarea')
      return
    }
    expect(() => controls.textarea(context())).toThrow(/TextArea/)
    const TextArea = defineComponent({ render: () => null })
    const Input = Object.assign(defineComponent({ render: () => null }), { TextArea })
    expect((create({ ...host, Input }).textarea(context()) as VNode).type).toBe(TextArea)
  })

  it.each([
    ['select', false, 'change'],
    ['select', true, 'popup-close'],
    ['date', false, 'change'],
    ['dateRange', false, 'popup-close'],
    ['dateTime', false, 'popup-close'],
    ['dateTimeRange', false, 'popup-close'],
    ['time', false, 'popup-close'],
  ] as const)(
    'commits %s (multiple=%s) on %s and preserves host callbacks',
    (type, multi, mode) => {
      const visibility = element
        ? 'onVisibleChange'
        : type === 'select'
          ? 'onDropdownVisibleChange'
          : 'onOpenChange'
      const onChange = vi.fn()
      const onVisible = vi.fn()
      const commit = vi.fn()
      const setPopupOpen = vi.fn()
      const ctx = context({
        mode: 'edit',
        fieldProps: {
          ...(multi ? (element ? { multiple: true } : { mode: 'multiple' }) : {}),
          onChange,
          [visibility]: onVisible,
        },
        cellEdit: { autoOpen: true, commit, cancel: vi.fn(), setPopupOpen },
      })
      const props = (controls[type](ctx) as VNode).props!
      const openProp = element ? 'automaticDropdown' : 'defaultOpen'
      expect(props[openProp]).toBe(true)
      const userOverride = { ...ctx, fieldProps: { ...ctx.fieldProps, [openProp]: false } }
      expect((controls[type](userOverride) as VNode).props?.[openProp]).toBe(false)

      props[visibility](true)
      props[event]('selected')
      props.onChange('selected', 'host metadata')
      expect(ctx.onChange).toHaveBeenCalledOnce()
      expect(onChange).toHaveBeenCalledExactlyOnceWith('selected', 'host metadata')
      expect(commit).toHaveBeenCalledTimes(mode === 'change' ? 1 : 0)
      props[visibility](false)
      expect(commit).toHaveBeenCalledExactlyOnceWith(mode)
      expect(setPopupOpen.mock.calls).toEqual([[true], [false]])
      expect(onVisible.mock.calls).toEqual([[true], [false]])

      for (const fieldMode of ['query', 'edit'] as const) {
        const manual = (controls[type]({ ...ctx, mode: fieldMode, cellEdit: undefined }) as VNode)
          .props!
        expect(manual[openProp]).toBeUndefined()
        expect(manual.onChange).toBe(onChange)
        expect(manual[visibility]).toBe(onVisible)
      }
    },
  )

  it('defaults text and numeric controls to autocomplete="off" while allowing fieldProps override', () => {
    expect((controls.text(context()) as VNode).props?.autocomplete).toBe('off')
    expect((controls.digit(context()) as VNode).props?.autocomplete).toBe('off')
    expect((controls.money(context()) as VNode).props?.autocomplete).toBe('off')
    expect(
      (controls.text(context({ fieldProps: { autocomplete: 'email' } })) as VNode).props
        ?.autocomplete,
    ).toBe('email')
  })
})
