<script setup lang="ts">
import { computed, h, inject, ref } from 'vue'
import {
  Input,
  VTableQuery,
  useTableQuery,
  type TableControls,
  type TableQueryField,
  type TableQueryInstance,
  type TableQueryLocale,
} from '@vtable-guild/vtable-guild'

interface Values {
  keyword: string
  internal: string
}

const lang = inject('vtg-demo-lang', ref('zh-CN'))
const english = computed(() => lang.value.startsWith('en'))
const labels = computed(() =>
  english.value
    ? {
        keyword: 'Keyword',
        placeholder: 'Enter a keyword',
        invalid: 'Enter a non-empty keyword',
        submit: 'Search from a page button',
        reset: 'Reset from a page button',
        callbacks: 'Submission callbacks',
        events: 'Component events',
        result: 'Last component result',
        waiting: 'Not called yet',
        params: 'Submitted params',
      }
    : {
        keyword: '关键词',
        placeholder: '请输入关键词',
        invalid: '请输入非空关键词',
        submit: '从页面按钮查询',
        reset: '从页面按钮重置',
        callbacks: '提交回调',
        events: '组件事件',
        result: '最近一次组件返回值',
        waiting: '尚未调用',
        params: '已提交参数',
      },
)
const locale = computed<Partial<TableQueryLocale>>(() =>
  english.value
    ? {
        label: 'Query',
        validationFailed: 'Validation failed',
      }
    : {},
)
const queryForm = ref<TableQueryInstance>()
const callbacks = ref(0)
const events = ref(0)
const result = ref<boolean>()
const errors = ref<Partial<Record<keyof Values, string>>>({})
const query = useTableQuery<Values>({
  defaultValues: { keyword: '', internal: 'demo' },
  transform: (params) => ({ ...params, keyword: params.keyword?.trim() }),
  onSubmit() {
    callbacks.value++
  },
})
const fields = computed<TableQueryField<Values>[]>(() => [
  {
    name: 'keyword',
    label: labels.value.keyword,
    fieldProps: { placeholder: labels.value.placeholder },
  },
  { name: 'internal', hidden: true },
])
// This demo uses the library's input; applications can register their host controls.
const controls: TableControls = {
  text: (context) =>
    h(Input, {
      ...context.fieldProps,
      id: context.id,
      value: String(context.value ?? ''),
      disabled: context.disabled || context.readonly,
      'data-testid': 'query-submit-entry-input',
      'onUpdate:value': context.onChange,
    }),
}
function validate(values: Readonly<Values>) {
  const valid = values.keyword.trim().length > 0
  errors.value = valid ? {} : { keyword: labels.value.invalid }
  return valid
}
async function submitQuery() {
  result.value = (await queryForm.value?.submit()) ?? false
}
async function resetQuery() {
  result.value = (await queryForm.value?.reset()) ?? false
}
</script>

<template>
  <form @submit.prevent="submitQuery" @reset.prevent="resetQuery">
    <VTableQuery
      ref="queryForm"
      root-tag="div"
      form-mode="builtin"
      :query="query"
      :fields="fields"
      :controls="controls"
      :locale="locale"
      :submitter="false"
      :preserve="false"
      :validate="validate"
      :errors="errors"
      @submitted="events++"
      @reset="events++"
    />
    <p>
      <button type="submit" data-testid="query-submit-entry-submit">{{ labels.submit }}</button>
      <button type="reset" data-testid="query-submit-entry-reset">{{ labels.reset }}</button>
    </p>
  </form>
  <p role="status">
    {{ labels.callbacks }}:
    <span data-testid="query-submit-entry-callbacks">{{ callbacks }}</span> · {{ labels.events }}:
    <span data-testid="query-submit-entry-events">{{ events }}</span> · {{ labels.result }}:
    <span data-testid="query-submit-entry-result">{{ result ?? labels.waiting }}</span>
  </p>
  <p>{{ labels.params }}</p>
  <pre data-testid="query-submit-entry-params">{{
    JSON.stringify(query.params.value ?? {}, null, 2)
  }}</pre>
</template>
