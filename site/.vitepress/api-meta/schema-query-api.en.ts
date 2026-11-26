import type { ReferenceApiTable } from './types'

export const schemaQueryApiTablesEn = {
  'schema-query-events': {
    headers: ['Event', 'Payload', 'Description'],
    rows: [
      [
        '`submitted`',
        '`(success: boolean) => void`',
        'Emitted after the component finishes calling `query.submit()` while the operation remains current. The payload reports query transform and callback success. Operations stopped before that call, including failed component validation, disabling, cancellation or disposal, emit no event. Read network results from the request manager.',
      ],
      [
        '`reset`',
        '`(success: boolean) => void`',
        'Emitted after the component finishes calling `query.reset()` while the operation remains current. The payload reports query transform and reset callback success. Operations stopped earlier, such as failed component validation, emit no event.',
      ],
      [
        '`update:collapsed`',
        '`(collapsed: boolean) => void`',
        'The state after a component expand or collapse action. Use with `v-model:collapsed`.',
      ],
    ],
  },
  'schema-query-instance': {
    headers: ['Method', 'Type', 'Description'],
    rows: [
      [
        '`submit`',
        '`() => Promise<boolean>`',
        'Captures which fields to omit for the current draft under `preserve` before running host form validation and custom `validate`. On success, calls `query.submit()` with those omissions. Returns `true` when transforms and the callback succeed. Returns `false` for validation failure, disabling, cancellation, obsolete work, or failed transforms or callbacks.',
      ],
      [
        '`reset`',
        '`() => Promise<boolean>`',
        'Restores the default draft, then captures which fields to omit under `preserve` using their visibility at that point. Clears host validation messages, runs custom `validate` and, on success, calls `query.reset()` with those omissions. Returns `true` when transforms and the reset callback succeed. Returns `false` for failed or obsolete work.',
      ],
      [
        '`cancel`',
        '`() => void`',
        'Cancels a pending component operation so its method resolves to `false`, retaining the draft for further editing. Requests already sent by the application are cancelled through `useTableRequest` or the application request manager.',
      ],
    ],
  },
} as const satisfies Record<string, ReferenceApiTable>
