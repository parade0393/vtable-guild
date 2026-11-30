import { h } from 'vue'
import type { Component } from 'vue'
import type { ColumnValue } from './types/presentation'
import type {
  TableBuiltinControlValueType,
  TableControlCellCommitMode,
  TableControlComponents,
  TableControlContext,
  TableControlRenderer,
  TableControls,
  TableQueryFormAdapter,
} from './types/controls'
import { TABLE_QUERY_FORM_ADAPTER } from './types/controls'

function optionKey(value: ColumnValue) {
  return `${typeof value}:${String(value)}`
}

function chainHandler(
  first: unknown,
  second: (...args: unknown[]) => void,
): (...args: unknown[]) => void {
  const handlers = Array.isArray(first) ? first : typeof first === 'function' ? [first] : []
  return (...args: unknown[]) => {
    for (const handler of handlers) {
      if (typeof handler === 'function') handler(...args)
    }
    second(...args)
  }
}

function createControls(host: TableControlComponents, element: boolean): TableControls {
  function popupProps(context: TableControlContext) {
    const light = context.lightFilter
    if (!light) return {}
    // Keep events from the native option/calendar popup inside the enclosing query popup.
    return element
      ? { appendTo: light.getPopupContainer() }
      : { getPopupContainer: light.getPopupContainer }
  }

  function popupDefaults(context: TableControlContext) {
    const light = context.lightFilter
    if (!light && !context.cellEdit?.autoOpen) return {}
    const open = !light?.grouped
    return element ? { automaticDropdown: open } : { defaultOpen: open }
  }

  function popupControl(
    renderer: TableControlRenderer,
    commitOn:
      | TableControlCellCommitMode
      | ((context: TableControlContext) => TableControlCellCommitMode),
    lightFilter?: TableControlRenderer['lightFilter'],
    visibilityEvent = element ? 'onVisibleChange' : 'onOpenChange',
  ): TableControlRenderer {
    const render: TableControlRenderer = (context) => {
      const bridge = context.cellEdit
      if (!bridge) return renderer(context)
      const mode = typeof commitOn === 'function' ? commitOn(context) : commitOn
      const fieldProps = context.fieldProps
      return renderer({
        ...context,
        fieldProps: {
          ...fieldProps,
          ...(mode === 'change'
            ? { onChange: chainHandler(fieldProps.onChange, () => bridge.commit('change')) }
            : {}),
          [visibilityEvent]: chainHandler(fieldProps[visibilityEvent], (open) => {
            if (typeof open !== 'boolean') return
            bridge.setPopupOpen(open)
            if (!open && mode === 'popup-close') bridge.commit('popup-close')
          }),
        },
      })
    }
    return Object.assign(render, { lightFilter, cellEdit: { commitOn, autoOpen: true } })
  }

  function inlineCommitProps(context: TableControlContext, multiline: boolean) {
    const cellEdit = context.cellEdit
    if (!cellEdit) return {}
    const userProps = context.fieldProps
    const handleKeydown = (event: unknown) => {
      if (!(event instanceof KeyboardEvent)) return
      if (event.key === 'Escape') {
        event.stopPropagation()
        event.preventDefault()
        cellEdit.cancel()
        return
      }
      if (event.key !== 'Enter' || event.isComposing || event.defaultPrevented) return
      // A plain Enter breaks the line in a multi-line control; Ctrl/Cmd+Enter commits it.
      if (multiline ? event.ctrlKey || event.metaKey : element) {
        event.preventDefault()
        cellEdit.commit('explicit')
      }
    }
    if (element || multiline) {
      return {
        onKeydown: chainHandler(userProps.onKeydown, handleKeydown),
      }
    }
    return {
      onPressEnter: chainHandler(userProps.onPressEnter, (event: unknown) => {
        if (event instanceof KeyboardEvent) {
          if (event.isComposing) return
          // The same Enter must not activate the edit trigger after focus is restored.
          event.preventDefault()
        }
        cellEdit.commit('explicit')
      }),
      onKeydown: chainHandler(userProps.onKeydown, handleKeydown),
    }
  }

  function control(
    component: Component,
    context: TableControlContext,
    defaults = {},
    range = false,
    popup = false,
    inlineCommit: boolean | 'multiline' = false,
  ) {
    const update = element ? 'onUpdate:modelValue' : 'onUpdate:value'
    const model = element ? 'modelValue' : 'value'
    return h(component, {
      ...defaults,
      ...(popup ? popupDefaults(context) : {}),
      ...context.fieldProps,
      ...(inlineCommit ? inlineCommitProps(context, inlineCommit === 'multiline') : {}),
      ...(popup ? popupProps(context) : {}),
      [model]: context.value,
      [update]: context.onChange,
      id: element && range && context.id ? [context.id, `${context.id}-end`] : context.id,
      name: element && range && context.name ? [context.name, `${context.name}-end`] : context.name,
      'aria-label': context.fieldProps['aria-label'] ?? context.name,
      disabled: context.disabled || context.readonly,
      'aria-invalid': context.error ? true : undefined,
      ...(element
        ? { readonly: context.readonly }
        : { status: context.error ? 'error' : undefined }),
    })
  }

  function inlineControl(renderer: TableControlRenderer): TableControlRenderer {
    return Object.assign(renderer, { cellEdit: { commitOn: 'blur' as const } })
  }

  const isSingleSelect = ({ fieldProps }: TableControlContext) =>
    element ? !fieldProps.multiple : fieldProps.mode !== 'multiple' && fieldProps.mode !== 'tags'

  const select = popupControl(
    (context) => {
      const choices = new Map(context.options.map((option) => [optionKey(option.value), option]))
      const encode = (value: unknown) => {
        if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean')
          return undefined
        const key = optionKey(value)
        if (!choices.has(key)) choices.set(key, { value, label: String(value) })
        return key
      }
      const value = Array.isArray(context.value) ? context.value.map(encode) : encode(context.value)
      const decode = (value: unknown): unknown =>
        Array.isArray(value)
          ? value.map(decode)
          : typeof value === 'string'
            ? choices.get(value)?.value
            : undefined
      const mapped = {
        ...context,
        value,
        onChange: (next: unknown) => context.onChange(decode(next)),
      }
      const options = [...choices].map(([value, option]) => ({ ...option, value }))
      if (element) {
        if (!host.Option) throw new Error('Element Plus table controls require ElOption as Option')
        return h(
          host.Select,
          {
            ...popupDefaults(context),
            ...context.fieldProps,
            ...popupProps(context),
            modelValue: value,
            'onUpdate:modelValue': mapped.onChange,
            id: context.id,
            disabled: context.disabled || context.readonly,
            'aria-label': context.fieldProps['aria-label'] ?? context.name,
            loading: context.loading,
            'aria-invalid': context.error ? true : undefined,
            ...(context.onSearch
              ? { filterable: true, remote: true, remoteMethod: context.onSearch }
              : {}),
          },
          {
            default: () =>
              options.map((option) => h(host.Option!, { ...option, key: option.value })),
          },
        )
      }
      return control(
        host.Select,
        {
          ...mapped,
          fieldProps: {
            ...context.fieldProps,
            options,
            loading: context.loading,
            ...(context.onSearch
              ? { showSearch: true, filterOption: false, onSearch: context.onSearch }
              : {}),
          },
        },
        {},
        false,
        true,
      )
    },
    (context) => (isSingleSelect(context) ? 'change' : 'popup-close'),
    { submitOnChange: true, closeOnChange: isSingleSelect },
    element ? 'onVisibleChange' : 'onDropdownVisibleChange',
  )
  const date = (type: string, format: string, range = false) => {
    const renderer: TableControlRenderer = (context) => {
      const component = range && !element ? host.RangePicker : host.DatePicker
      if (!component) throw new Error('Ant Design Vue range fields require RangePicker')
      // RangePicker discards its typed text if an outside mousedown closes it before blur.
      const keepOpen =
        !element &&
        type === 'daterange' &&
        context.cellEdit?.closingPopup &&
        context.fieldProps.open === undefined
      return control(
        component,
        keepOpen ? { ...context, fieldProps: { ...context.fieldProps, open: true } } : context,
        element
          ? { type, valueFormat: format }
          : { valueFormat: format, ...(type.includes('time') ? { showTime: true } : {}) },
        range,
        true,
      )
    }
    // Time-bearing pickers emit intermediate values while their native panel stays open.
    const hasTime = type.includes('time')
    return popupControl(
      renderer,
      hasTime || range ? 'popup-close' : 'change',
      hasTime ? undefined : { submitOnChange: true, closeOnChange: true },
    )
  }
  const time = popupControl((context) => {
    if (!host.TimePicker) throw new Error('Time fields require TimePicker')
    return control(host.TimePicker, context, { valueFormat: 'HH:mm:ss' }, false, true)
  }, 'popup-close')
  const formAdapter =
    host.Form && host.FormItem
      ? Object.freeze({
          kind: element ? 'element-plus' : 'antdv',
          Form: host.Form,
          FormItem: host.FormItem,
          Button: host.Button,
        } satisfies TableQueryFormAdapter)
      : undefined

  const text = inlineControl((context) =>
    control(host.Input, context, { autocomplete: 'off' }, false, false, true),
  )
  const digit = inlineControl((context) =>
    control(host.InputNumber, context, { autocomplete: 'off' }, false, false, true),
  )
  const textarea = Object.assign(
    inlineControl((context) => {
      const component = element
        ? (host.TextArea ?? host.Input)
        : (host.TextArea ?? (host.Input as { TextArea?: Component }).TextArea)
      if (!component) throw new Error('Ant Design Vue textarea fields require TextArea')
      return control(
        component,
        context,
        {
          autocomplete: 'off',
          ...(element && !host.TextArea ? { type: 'textarea' } : {}),
          // One row is as tall as a single-line input, so the control never makes its row
          // taller on its own; in the stable edit layout it is stretched to the cell instead.
          ...(context.mode === 'edit' ? { rows: 1 } : {}),
        },
        false,
        false,
        'multiline',
      )
    }),
    { fill: true },
  )

  return Object.freeze({
    ...(formAdapter ? { [TABLE_QUERY_FORM_ADAPTER]: formAdapter } : {}),
    text,
    textarea,
    select,
    enum: select,
    digit,
    money: digit,
    date: date('date', 'YYYY-MM-DD'),
    dateRange: date('daterange', 'YYYY-MM-DD', true),
    dateTime: date('datetime', 'YYYY-MM-DD HH:mm:ss'),
    dateTimeRange: date('datetimerange', 'YYYY-MM-DD HH:mm:ss', true),
    time,
  } satisfies Record<TableBuiltinControlValueType, TableControlRenderer> & TableControls)
}

export function createAntdvTableControls(components: TableControlComponents): TableControls {
  return createControls(components, false)
}
export function createElementPlusTableControls(components: TableControlComponents): TableControls {
  return createControls(components, true)
}
