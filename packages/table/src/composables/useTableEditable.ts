import { computed, h, shallowRef, toValue } from 'vue'
import type { VNodeChild } from 'vue'
import type { ColumnType, ColumnsType, CustomRenderContext, Key } from '../types/column'
import type {
  TableColumnEditor,
  TableEditableActiveCell,
  TableEditableFieldContext,
  TableEditErrorPlacement,
  TableEditLayout,
  TableEditTrigger,
  UseTableEditableOptions,
  UseTableEditableReturn,
} from '../types/editable'
import type { TableEditContext, TableEditDraftContext } from '../types/editing'
import type { TableBodyCellSlotProps } from '../types/table'
import type { TableControlCellCommitReason } from '../types/controls'
import { createTableEdit } from './useTableEdit'
import { createRecordCloner } from '../utils/snapshot'
import { stateEqual } from '../utils/stateEqual'
import { equalClonedDrafts } from '../utils/draftEqual'
import { fieldPath, getField, setField } from '../utils/fieldPath'
import TableEditableCell from '../components/TableEditableCell'
import { valueEnumEntries } from '../utils/valueEnum'

type DisplayCell = TableBodyCellSlotProps<Record<string, unknown>>

interface ActiveCellSession<T extends object> {
  key: Key
  columnKey: Key
  path: string[]
  ownsDraft: boolean
  baselineDraft: T
  baselineRevision: number
  activationToken: number
  failedCommit?: { revision: number; validate: TableColumnEditor<T>['validate'] }
}

interface PendingCommit<T extends object> {
  activationToken: number
  promise: Promise<boolean | T>
}

function leaves<T extends object>(columns: ColumnsType<T>): ColumnType<T>[] {
  return columns.flatMap((column) =>
    typeof column === 'symbol'
      ? []
      : 'children' in column
        ? leaves(column.children as ColumnsType<T>)
        : [column as ColumnType<T>],
  )
}

function getFieldName<T extends object>(column: ColumnType<T>): string {
  return Array.isArray(column.dataIndex) ? column.dataIndex.join('.') : String(column.dataIndex)
}

function getEditorColumnKey<T extends object>(column: ColumnType<T>): Key | undefined {
  if (column.key !== undefined) return column.key
  if (column.dataIndex === undefined) return undefined
  return Array.isArray(column.dataIndex)
    ? `path:${JSON.stringify(column.dataIndex)}`
    : `key:${String(column.dataIndex)}`
}

function matchesColumn<T extends object>(session: ActiveCellSession<T>, column: ColumnType<T>) {
  if (column.dataIndex === undefined || session.columnKey !== getEditorColumnKey(column))
    return false
  const path = fieldPath(column.dataIndex)
  return (
    path.length === session.path.length && path.every((part, i) => String(part) === session.path[i])
  )
}

/** Optional column-to-editor wiring on top of the same useTableEdit row state. */
export function useTableEditable<T extends object>(
  options: UseTableEditableOptions<T>,
): UseTableEditableReturn<T> {
  const trigger: TableEditTrigger = options.trigger ?? 'manual'
  const layout: TableEditLayout = options.layout ?? 'stable'
  const errorPlacement: TableEditErrorPlacement = options.errorPlacement ?? 'inline'
  const showRowError = options.showRowError !== false
  const clone = createRecordCloner(options.clone)
  const sameDraft = options.isDraftEqual ?? (options.clone ? equalClonedDrafts : stateEqual)
  const sessions = shallowRef(new Map<Key, ActiveCellSession<T>>())
  const pendingCommits = new Map<Key, PendingCommit<T>>()
  let activationVersion = 0
  let nextActivationToken = 1
  let pendingFocusToken: number | undefined

  const fields = () =>
    leaves(toValue(options.columns)).filter(
      (column) => column.editor && column.dataIndex !== undefined,
    )

  function context(
    column: ColumnType<T>,
    draft: T,
    edit: TableEditDraftContext<T>,
  ): TableEditableFieldContext<T> {
    return {
      ...edit,
      name: getFieldName(column),
      column,
      draft: clone(draft),
      original: edit.original && clone(edit.original),
      value: getField(draft, column.dataIndex!),
    }
  }

  function convert(record: T, edit: TableEditDraftContext<T>, saving: boolean) {
    const result = clone(record)
    for (const column of fields()) {
      const editor = column.editor as TableColumnEditor<T>
      const callback = saving ? editor.transform : editor.convertValue
      if (callback)
        setField(
          result,
          column.dataIndex!,
          callback(getField(result, column.dataIndex!), context(column, result, edit)),
        )
    }
    return result
  }

  async function validateFields(draft: T, state: TableEditContext<T>, columns: ColumnType<T>[]) {
    const errors: Record<string, string> = {}
    for (const column of columns) {
      const editor = column.editor
      if (!editor || column.dataIndex === undefined) continue
      const field = context(column, draft, state)
      const failure = await editor.validate?.(field.value, { ...field, signal: state.signal })
      if (state.signal.aborted) return
      if (failure) errors[field.name] = failure
    }
    if (Object.keys(errors).length) return { fields: errors }
  }

  async function validate(draft: T, state: TableEditContext<T>, columns: ColumnType<T>[]) {
    const errors = await validateFields(draft, state, columns)
    if (state.signal.aborted || errors) return errors
    return options.validate?.(draft, state)
  }

  const { getDraftRevision, peekOriginal, ...edit } = createTableEdit<T>({
    ...options,
    toDraft: (record, state) => convert(record, state, false),
    toValue: (record, state) => convert(record, state, true),
    validate: (draft, state) => validate(draft, state, fields()),
  })

  function keyOf(record: T): Key {
    return (
      typeof options.rowKey === 'function' ? options.rowKey(record) : record[options.rowKey]
    ) as Key
  }

  function clearSession(session: ActiveCellSession<T>) {
    const { key, activationToken } = session
    if (sessions.value.get(key)?.activationToken !== activationToken) return
    const next = new Map(sessions.value)
    next.delete(key)
    sessions.value = next
    if (pendingFocusToken === activationToken) pendingFocusToken = undefined
  }

  function updateSession(session: ActiveCellSession<T>, patch: Partial<ActiveCellSession<T>>) {
    const current = sessions.value.get(session.key)
    if (current?.activationToken !== session.activationToken) return
    sessions.value = new Map(sessions.value).set(session.key, { ...current, ...patch })
  }

  function consumeAutoFocus(token: number) {
    if (pendingFocusToken !== token) return false
    pendingFocusToken = undefined
    return true
  }

  function evaluateCondition<TValue>(
    value: TValue | ((context: TableEditableFieldContext<T>) => TValue) | undefined,
    field: TableEditableFieldContext<T>,
  ): TValue | undefined {
    return typeof value === 'function'
      ? (value as (context: TableEditableFieldContext<T>) => TValue)(field)
      : value
  }

  function resolveSourceRecord(key: Key, fallback: T): T {
    const source = toValue(options.dataSource)
    if (!source) return fallback
    return source.find((row) => keyOf(row) === key) ?? fallback
  }

  function cellEditCondition(editor: TableColumnEditor<T>) {
    if (editor.editable === false || editor.readonly === true || editor.disabled === true)
      return false
    if (
      typeof editor.editable !== 'function' &&
      typeof editor.readonly !== 'function' &&
      typeof editor.disabled !== 'function'
    )
      return true
    return (field: TableEditableFieldContext<T>) =>
      evaluateCondition(editor.editable, field) !== false &&
      !evaluateCondition(editor.readonly, field) &&
      !evaluateCondition(editor.disabled, field)
  }

  function canEditCell({
    column,
    record,
  }: Pick<CustomRenderContext<T>, 'record' | 'column'>): boolean {
    if (!column.editor || column.dataIndex === undefined) return false
    const condition = cellEditCondition(column.editor)
    if (typeof condition === 'boolean') return condition
    const key = keyOf(record)
    const draft = edit.getDraft(key)
    const original = draft ? edit.getOriginal(key) : record
    const state = { key, original, isNew: draft !== undefined && original === undefined }
    return condition(context(column, draft ?? convert(record, state, false), state))
  }

  async function runCommitCell(
    session: ActiveCellSession<T> | undefined,
    reason: TableControlCellCommitReason | 'switch',
  ): Promise<boolean | T> {
    if (!session) return true
    const { key, activationToken } = session
    const current = sessions.value.get(key)
    if (current?.activationToken !== activationToken) return true

    const existing = pendingCommits.get(key)
    if (existing?.activationToken === activationToken) return existing.promise

    const revision = getDraftRevision(key)
    const currentDraft = edit.getDraft(key)
    if (!currentDraft || revision === undefined) {
      clearSession(session)
      return true
    }

    const column = fields().find((field) => matchesColumn(session, field))
    const fieldRule = column?.editor ? column.editor.validate : undefined
    if (
      column &&
      reason !== 'explicit' &&
      current.failedCommit?.revision === revision &&
      current.failedCommit.validate === fieldRule
    ) {
      return false
    }

    const promise = (async () => {
      if (!column) {
        // Switching from a removed or rebound editor must start from the pre-edit record,
        // even if the caller passed the draft that was still displayed when clicked.
        const original = peekOriginal(key)
        if (!(await cancelCell(key))) return false
        return original ?? true
      }

      if (revision === session.baselineRevision || sameDraft(currentDraft, session.baselineDraft)) {
        const closed = !session.ownsDraft || (await edit.cancel(key))
        if (closed) clearSession(session)
        else updateSession(session, { failedCommit: { revision, validate: fieldRule } })
        return closed
      }

      let signal: AbortSignal | undefined
      const saved = await edit.save(key, {
        validate: (draft, state) => {
          signal = state.signal
          return validateFields(draft, state, [column])
        },
        validateRemaining: (draft, state) =>
          validateFields(
            draft,
            state,
            fields().filter((field) => !matchesColumn(session, field)),
          ),
        validateRow: options.validate,
      })
      if (saved !== undefined) {
        clearSession(session)
        return saved
      }

      if (!edit.isEditing(key)) {
        clearSession(session)
      } else if (signal && !signal.aborted) {
        updateSession(session, { failedCommit: { revision, validate: fieldRule } })
      }
      return false
    })()

    const pending = { activationToken, promise }
    pendingCommits.set(key, pending)
    try {
      return await promise
    } finally {
      if (pendingCommits.get(key) === pending) pendingCommits.delete(key)
    }
  }

  async function commitCell(key: Key, column?: ColumnType<T>): Promise<boolean> {
    const session = sessions.value.get(key)
    if (column && session && !matchesColumn(session, column)) return true
    return (await runCommitCell(session, 'explicit')) !== false
  }

  async function cancelCell(key: Key, column?: ColumnType<T>): Promise<boolean> {
    const session = sessions.value.get(key)
    if (!session) return false
    if (column && !matchesColumn(session, column)) return false

    if (session.ownsDraft) {
      const cancelled = await edit.cancel(key)
      if (cancelled) {
        clearSession(session)
        return true
      }
      return false
    }

    const restored = edit.setDraft(key, () => clone(session.baselineDraft))
    if (restored) {
      clearSession(session)
      return true
    }
    return false
  }

  async function startCell(record: T, column: ColumnType<T>): Promise<boolean> {
    const columnKey = getEditorColumnKey(column)
    if (columnKey === undefined || !column.editor || column.dataIndex === undefined) return false

    let key = keyOf(record)
    let savedRecord: T | undefined
    const version = activationVersion
    const currentSession = sessions.value.get(key)
    if (currentSession && matchesColumn(currentSession, column) && edit.isEditing(key)) return true

    // Wait for any in-flight commit or save on the target row before switching.
    const rowPending = pendingCommits.get(key)
    if (rowPending) {
      const result = await rowPending.promise
      if (version !== activationVersion || result === false) return false
      if (result !== true) savedRecord = result
    } else if (edit.savingKeys.value.has(key)) {
      const saved = await edit.save(key)
      if (version !== activationVersion || saved === undefined) return false
      savedRecord = saved
    }

    // Commit another active cell in the same row before switching to the new column.
    const sameRowSession = sessions.value.get(key)
    if (sameRowSession && !matchesColumn(sameRowSession, column)) {
      const result = await runCommitCell(sameRowSession, 'switch')
      if (version !== activationVersion || result === false) return false
      if (result !== true) savedRecord = result
    }
    if (savedRecord) key = keyOf(savedRecord)

    // In single mode, commit any active cell on another row before opening this row.
    if (options.mode !== 'multiple') {
      const otherKeys = [...sessions.value.keys()].filter((activeKey) => activeKey !== key)
      for (const otherKey of otherKeys) {
        const result = await runCommitCell(sessions.value.get(otherKey), 'switch')
        if (version !== activationVersion || result === false) return false
      }
    }

    const latestRecord = resolveSourceRecord(key, savedRecord ?? record)
    const ownsDraft = !edit.isEditing(key)
    if (ownsDraft) {
      const condition = cellEditCondition(column.editor)
      if (condition === false) return false
      const acceptDraft =
        typeof condition === 'function'
          ? (draft: T) =>
              condition(context(column, draft, { key, original: latestRecord, isNew: false }))
          : undefined
      if (!edit.start(latestRecord, acceptDraft)) return false
    } else if (!canEditCell({ record: latestRecord, column })) {
      return false
    }

    const baselineRevision = getDraftRevision(key)
    const draft = edit.getDraft(key)
    if (!draft || baselineRevision === undefined) return false

    const token = nextActivationToken++
    pendingFocusToken = token
    sessions.value = new Map(sessions.value).set(key, {
      key,
      columnKey,
      path: fieldPath(column.dataIndex).map(String),
      ownsDraft,
      baselineDraft: clone(draft),
      baselineRevision,
      activationToken: token,
    })
    return true
  }

  function getCell(cell: Pick<CustomRenderContext<T>, 'record' | 'column'>) {
    const key = keyOf(cell.record)
    const draft = edit.getDraft(key)
    const editor = cell.column.editor
    if (!draft || !editor || cell.column.dataIndex === undefined) return

    const session = sessions.value.get(key)
    if (trigger !== 'manual') {
      if (!session || !matchesColumn(session, cell.column)) return
    }

    const field = context(cell.column, draft, {
      key,
      original: edit.getOriginal(key),
      isNew: edit.newRecords.value.some((row) => keyOf(row) === key),
    })
    const readonly =
      evaluateCondition(editor.editable, field) === false ||
      !!evaluateCondition(editor.readonly, field)
    if (readonly && trigger === 'manual') return

    const candidates = [
      ...(toValue(editor.options) ??
        toValue(editor.dictionary?.options) ??
        valueEnumEntries(cell.column.valueEnum).flatMap(([value, item]) => {
          const label = typeof item === 'string' ? item : item.text
          return typeof label === 'string'
            ? [{ value, label, ...(typeof item === 'object' ? { status: item.status } : {}) }]
            : []
        })),
    ]
    for (const value of Array.isArray(field.value) ? field.value : [field.value]) {
      if (
        (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') ||
        candidates.some((item) => item.value === value)
      )
        continue
      const known = toValue(editor.dictionary?.valueEnum)?.get(value)
      const label = typeof known === 'string' ? known : known?.text
      if (typeof label === 'string') candidates.push({ value, label })
    }

    const rowError = edit.errors.value.get(key)
    const fieldError = rowError?.fields?.[field.name]
    const resolvedError =
      fieldError ??
      (trigger !== 'manual' && session && showRowError ? rowError?.message : undefined)

    return {
      key,
      column: cell.column,
      draft,
      value: field.value,
      valueType:
        editor.valueType ?? (cell.column.valueEnum ? 'select' : (cell.column.valueType ?? 'text')),
      fieldProps:
        typeof editor.fieldProps === 'function'
          ? editor.fieldProps(field)
          : (editor.fieldProps ?? {}),
      options: candidates,
      onSearch: editor.dictionary
        ? (keyword: string) => {
            void editor.dictionary!.search(keyword)
          }
        : undefined,
      loading: toValue(editor.dictionary?.loading) ?? false,
      disabled:
        readonly ||
        !!evaluateCondition(editor.disabled, field) ||
        edit.savingKeys.value.has(key) ||
        edit.cancellingKeys.value.has(key),
      readonly,
      error: resolvedError,
      name: field.name,
      mode: 'edit' as const,
      ...(trigger !== 'manual' && session
        ? {
            autoFocusToken: session.activationToken,
            consumeAutoFocus,
            cellEdit: {
              commit: (reason: TableControlCellCommitReason = 'explicit') => {
                void runCommitCell(session, reason)
              },
              cancel: () => {
                if (sessions.value.get(key)?.activationToken === session.activationToken)
                  void cancelCell(key, cell.column)
              },
              setPopupOpen: () => {},
            },
          }
        : {}),
      onChange(value: unknown) {
        const active = getCell(cell)
        if (
          active &&
          !active.disabled &&
          sessions.value.get(key)?.activationToken === session?.activationToken
        ) {
          edit.setDraft(key, (current) => {
            setField(current, cell.column.dataIndex!, value)
            const linked = editor.onValueChange?.(
              value,
              context(cell.column, current, {
                key,
                original: edit.getOriginal(key),
                isNew: field.isNew,
              }),
            )
            return linked ? { ...current, ...linked } : current
          })
        }
      },
    }
  }

  /**
   * The cell as it was displayed before editing. Drafts are merged into `records`, so the
   * cell passed to bodyCell follows every keystroke and cannot size the hidden layer.
   */
  function getDisplayRecord(key: Key) {
    const session = sessions.value.get(key)
    // A cell opened on a row that was already being edited displayed the draft of that moment.
    return session && !session.ownsDraft
      ? session.baselineDraft
      : (peekOriginal(key) ?? session?.baselineDraft)
  }

  function save(key: Key) {
    const session = sessions.value.get(key)
    const promise = edit.save(key)
    if (session) {
      void promise.then((saved) => {
        if (saved !== undefined) clearSession(session)
      })
    }
    return promise
  }

  function cancel(key: Key) {
    const session = sessions.value.get(key)
    const promise = edit.cancel(key)
    if (session) {
      void promise.then((cancelled) => {
        if (cancelled) clearSession(session)
      })
    }
    return promise
  }

  async function cancelAll() {
    activationVersion++
    const results = await edit.cancelAll()
    const next = new Map(sessions.value)
    let changed = false
    for (const key of next.keys()) {
      if (!edit.isEditing(key)) {
        next.delete(key)
        changed = true
      }
    }
    if (changed) sessions.value = next
    return results
  }

  function reset() {
    activationVersion++
    edit.reset()
    sessions.value = new Map()
    pendingCommits.clear()
    pendingFocusToken = undefined
  }

  const activeCells = computed<ReadonlyMap<Key, TableEditableActiveCell>>(() => {
    const result = new Map<Key, TableEditableActiveCell>()
    for (const [key, session] of sessions.value) {
      result.set(key, { key, columnKey: session.columnKey, name: session.path.join('.') })
    }
    return result
  })

  return {
    ...edit,
    start: (record) => edit.start(record),
    save,
    cancel,
    cancelAll,
    reset,
    trigger,
    layout,
    errorPlacement,
    activeCells,
    canEditCell,
    startCell,
    commitCell,
    cancelCell,
    ui: options.ui,
    getCell,
    renderEditor(cell, ui, renderOptions) {
      const field = getCell(cell)
      if (!field) return undefined
      const stable = (renderOptions?.layout ?? layout) === 'stable'
      const original = stable ? getDisplayRecord(field.key) : undefined
      return h(TableEditableCell, {
        context: field,
        controls: toValue(options.controls),
        ui: ui ? { ...options.ui, ...ui } : options.ui,
        layout: stable ? 'stable' : 'flow',
        errorPlacement: renderOptions?.errorPlacement ?? errorPlacement,
        ...(stable
          ? {
              displayCell: original ? (cell as unknown as DisplayCell) : undefined,
              original: original as Record<string, unknown> | undefined,
              sizer: renderOptions?.sizer as ((cell: DisplayCell) => VNodeChild) | undefined,
              // A cell trigger copy already has the height of the display state.
              strut: trigger === 'manual',
            }
          : {}),
      })
    },
  }
}
