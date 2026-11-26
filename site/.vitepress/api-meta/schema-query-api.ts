import type { ReferenceApiTable } from './types'

export const schemaQueryApiTables = {
  'schema-query-events': {
    headers: ['事件', '参数', '说明'],
    rows: [
      [
        '`submitted`',
        '`(success: boolean) => void`',
        '组件调用 `query.submit()` 完成且操作仍有效后触发。参数表示查询转换与回调是否成功；组件校验失败、禁用、取消或卸载等提前结束的操作不触发。网络结果读取请求管理器状态。',
      ],
      [
        '`reset`',
        '`(success: boolean) => void`',
        '组件调用 `query.reset()` 完成且操作仍有效后触发。参数表示查询转换与重置回调是否成功；组件校验失败等提前结束的操作不触发。',
      ],
      [
        '`update:collapsed`',
        '`(collapsed: boolean) => void`',
        '组件展开或收起操作后的状态，配合 `v-model:collapsed` 使用。',
      ],
    ],
  },
  'schema-query-instance': {
    headers: ['方法', '类型', '说明'],
    rows: [
      [
        '`submit`',
        '`() => Promise<boolean>`',
        '按当前草稿和 `preserve` 确定本次省略的字段，再校验宿主表单并执行自定义 `validate`。校验通过后，将先前确定的字段列表用于 `query.submit()`。转换和回调成功返回 `true`。校验失败、禁用、取消、操作失效或转换及回调失败时返回 `false`。',
      ],
      [
        '`reset`',
        '`() => Promise<boolean>`',
        '先恢复默认草稿，再按此时的字段可见性和 `preserve` 确定本次省略的字段。清除宿主校验提示并通过自定义 `validate` 后，将先前确定的字段列表用于 `query.reset()`。转换和重置回调成功返回 `true`。失败或操作失效时返回 `false`。',
      ],
      [
        '`cancel`',
        '`() => void`',
        '取消等待中的组件层任务，使当前组件方法返回 `false`，保留草稿供继续编辑。已经发出的业务请求由 `useTableRequest` 或业务请求管理器取消。',
      ],
    ],
  },
} as const satisfies Record<string, ReferenceApiTable>
