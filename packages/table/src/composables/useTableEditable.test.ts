import { afterEach, describe, expect, it, vi } from 'vitest'
import { effectScope, ref, shallowRef, watch } from 'vue'
import type { MaybeRefOrGetter } from 'vue'
import { useTableEditable } from './useTableEditable'
import type { ColumnType, CustomRenderContext } from '../types/column'

interface Row {
  id: number
  profile: { name: string }
  amount: number
  day: string | Date
}
const source: Row = { id: 1, profile: { name: 'Before' }, amount: 3, day: '2026-01-01' }
const scopes: ReturnType<typeof effectScope>[] = []
afterEach(() => scopes.splice(0).forEach((scope) => scope.stop()))
function setup(extra = {}) {
  const scope = effectScope()
  scopes.push(scope)
  const convert = vi.fn((value) => new Date(`${value}T00:00:00Z`))
  const transform = vi.fn((value: unknown) => (value as Date).toISOString().slice(0, 10))
  const validate = vi.fn((value) => (value ? undefined : 'Name is required'))
  const columns: ColumnType<Row>[] = [
    { dataIndex: ['profile', 'name'], editor: { validate } },
    { dataIndex: 'day', valueType: 'date', editor: { convertValue: convert, transform } },
    {
      dataIndex: 'amount',
      editor: { valueType: 'digit', disabled: ({ draft }) => draft.amount === 0 },
    },
  ]
  const save = vi.fn()
  const edit = scope.run(() =>
    useTableEditable<Row>({
      rowKey: 'id',
      mode: 'multiple',
      columns,
      controls: { text: () => null, date: () => null, digit: () => null },
      onSave: save,
      ...extra,
    }),
  )!
  const cell = (index: number): CustomRenderContext<Row> => ({
    record: source,
    column: columns[index],
    index: 0,
    renderIndex: 0,
    text: undefined,
    value: undefined,
  })
  return { edit, columns, cell, convert, transform, validate, save }
}
describe('column editing protocol', () => {
  it.each([false, true])(
    'preserves writes to private class state (custom equality %s)',
    async (customEquality) => {
      class Money {
        #cents: number
        constructor(cents: number) {
          this.#cents = cents
        }
        get cents() {
          return this.#cents
        }
      }
      const row = { id: 1, price: new Money(15) }
      const column = { dataIndex: 'price', editor: {} }
      const onSave = vi.fn()
      const edit = useTableEditable<typeof row>({
        rowKey: 'id',
        trigger: 'click',
        columns: [column],
        controls: {},
        onSave,
        clone: (draft) => ({ ...draft, price: new Money(draft.price.cents) }),
        ...(customEquality && {
          isDraftEqual: (left: typeof row, right: typeof row) =>
            left.id === right.id && left.price.cents === right.price.cents,
        }),
      })
      await edit.startCell(row, column)
      expect(await edit.commitCell(1)).toBe(true)
      expect(onSave).not.toHaveBeenCalled()
      await edit.startCell(row, column)
      edit.getCell({ record: row, column })!.onChange(new Money(20))
      expect(await edit.commitCell(1)).toBe(true)
      expect(onSave).toHaveBeenCalledOnce()
      expect(onSave.mock.calls[0][0].price.cents).toBe(20)
      if (customEquality) {
        await edit.startCell(row, column)
        edit.setDraft(1, { price: new Money(25) })
        edit.setDraft(1, { price: new Money(15) })
        expect(await edit.commitCell(1)).toBe(true)
        expect(onSave).toHaveBeenCalledOnce()
      }
    },
  )

  it('preserves private state in a domain subclass of a built-in collection', async () => {
    class Account extends Set<string> {
      #balance: number
      constructor(balance: number) {
        super()
        this.#balance = balance
      }
      get balance() {
        return this.#balance
      }
    }
    const row = { id: 1, account: new Account(15) }
    const column = { dataIndex: 'account', editor: {} }
    const onSave = vi.fn()
    const edit = useTableEditable<typeof row>({
      rowKey: 'id',
      trigger: 'click',
      columns: [column],
      controls: {},
      onSave,
      clone: (row) => ({ ...row, account: new Account(row.account.balance) }),
    })
    await edit.startCell(row, column)
    edit.setDraft(1, { account: new Account(20) })
    expect(await edit.commitCell(1)).toBe(true)
    expect(onSave).toHaveBeenCalledOnce()
    expect(onSave.mock.calls[0][0].account.balance).toBe(20)
  })

  it('checks dynamic entry rules against converted field and sibling values', async () => {
    const record = { id: 1, value: '42' as number | string, limit: '50' as number | string }
    const convert = vi.fn(Number)
    const column: ColumnType<typeof record> = {
      dataIndex: 'value',
      editor: {
        convertValue: convert,
        editable: ({ value, draft, original }) =>
          value === 42 && draft.limit === 50 && original?.value === '42',
      },
    }
    const limit = { dataIndex: 'limit', editor: { convertValue: Number } }
    const edit = useTableEditable({
      rowKey: 'id',
      trigger: 'click',
      columns: [column, limit],
      controls: {},
    })
    expect(edit.canEditCell({ record, column })).toBe(true)
    expect(edit.isEditing(1)).toBe(false)
    convert.mockClear()
    expect(await edit.startCell(record, column)).toBe(true)
    expect(edit.getCell({ record, column })?.value).toBe(42)
    expect(edit.canEditCell({ record, column })).toBe(true)
    expect(convert).toHaveBeenCalledOnce()
    await edit.cancelCell(1)
    column.editor = { convertValue: convert, editable: ({ value }) => typeof value === 'string' }
    expect(await edit.startCell(record, column)).toBe(false)
    expect(edit.isEditing(1)).toBe(false)
    expect(edit.activeCells.value.size).toBe(0)
  })

  it('skips draft conversion when static entry conditions decide eligibility', async () => {
    const convert = vi.fn(Number)
    const record = { id: 1, value: '42' }
    const column = { dataIndex: 'value', editor: { convertValue: convert, disabled: false } }
    const edit = useTableEditable({
      rowKey: 'id',
      trigger: 'click',
      columns: [column],
      controls: {},
    })
    expect(edit.canEditCell({ record, column })).toBe(true)
    column.editor.disabled = true
    expect(edit.canEditCell({ record, column })).toBe(false)
    expect(await edit.startCell(record, column)).toBe(false)
    expect(convert).not.toHaveBeenCalled()
  })

  it('compares deep-cloned collections on unchanged, reverted and changed cell commits', async () => {
    const record = { id: 1, name: 'Alice', groups: new Map([[{ id: 1 }, new Set(['a'])]]) }
    const dataSource = ref([record])
    const column = { dataIndex: 'name', editor: {} }
    const onSave = vi.fn()
    const edit = useTableEditable<typeof record>({
      rowKey: 'id',
      trigger: 'click',
      columns: [column],
      controls: {},
      clone: structuredClone,
      onSave,
      dataSource,
      onChange: (rows) => {
        dataSource.value = rows
      },
    })
    expect(edit.records.value[0].name).toBe('Alice')
    dataSource.value[0].name = 'Alison'
    expect(edit.records.value[0].name).toBe('Alison')
    await edit.startCell(dataSource.value[0], column)
    expect(await edit.commitCell(1)).toBe(true)
    expect(onSave).not.toHaveBeenCalled()

    await edit.startCell(record, column)
    const field = edit.getCell({ record, column })!
    field.onChange('Bob')
    field.onChange(record.name)
    expect(await edit.commitCell(1)).toBe(true)
    expect(onSave).not.toHaveBeenCalled()

    await edit.startCell(record, column)
    edit.setDraft(1, (draft) => {
      for (const members of draft.groups.values()) members.add('b')
      return draft
    })
    expect(await edit.commitCell(1)).toBe(true)
    expect(onSave).toHaveBeenCalledOnce()
    expect([...onSave.mock.calls[0][0].groups.values()]).toEqual([new Set(['a', 'b'])])
    expect([...dataSource.value[0].groups.values()]).toEqual([new Set(['a', 'b'])])
  })

  it('reads, updates and converts dotted string keys without changing the nested field', async () => {
    const record = { id: 1, 'profile.name': 'Visible', profile: { name: 'Nested' } }
    const column = {
      dataIndex: 'profile.name',
      editor: {
        convertValue: (value: unknown) => `Edit:${value}`,
        transform: (value: unknown) => String(value).replace('Edit:', ''),
      },
    }
    const edit = useTableEditable({ rowKey: 'id', columns: [column], controls: {} })
    edit.start(record)
    const field = edit.getCell({ record, column })!
    expect(field.value).toBe('Edit:Visible')
    field.onChange('Edit:Updated')
    expect(edit.getValues()).toEqual([{ ...record, 'profile.name': 'Updated' }])
    expect(await edit.save(1)).toEqual({ ...record, 'profile.name': 'Updated' })
    expect(record.profile.name).toBe('Nested')
    expect(record['profile.name']).toBe('Visible')
  })

  it('keeps explicit options ahead of dictionary candidates, including an explicitly empty list', () => {
    const { edit, cell, columns } = setup()
    columns[2].editor = {
      options: [{ value: 3, label: 'Manual option' }],
      dictionary: {
        options: ref([
          { value: 3, label: 'Remote option' },
          { value: 4, label: 'Remote other' },
        ]),
        valueEnum: ref(new Map()),
        loading: ref(false),
        error: ref(null),
        search: vi.fn().mockResolvedValue(true),
      },
    }
    edit.start(source)
    expect(edit.getCell(cell(2))?.options).toEqual([{ value: 3, label: 'Manual option' }])
    columns[2].editor.options = []
    expect(edit.getCell(cell(2))?.options).toEqual([])
    expect(edit.getCell(cell(2))?.onSearch).toBeTypeOf('function')
  })

  it('converts once at start, edits isolated nested fields and transforms only submission snapshots', async () => {
    const { edit, cell, convert, transform, save } = setup()
    expect(edit.start(source)).toBe(true)
    expect(edit.getDraft(1)?.day).toBeInstanceOf(Date)
    edit.getCell(cell(0))!.onChange('After')
    expect(edit.getDraft(1)?.profile.name).toBe('After')
    expect(source.profile.name).toBe('Before')
    edit.getCell(cell(1))
    edit.getCell(cell(1))
    expect(convert).toHaveBeenCalledOnce()
    expect(transform).not.toHaveBeenCalled()
    const saved = await edit.save(1)
    expect(saved?.day).toBe('2026-01-01')
    expect(save).toHaveBeenCalledOnce()
    expect(transform).toHaveBeenCalledOnce()
  })
  it('keeps invalid drafts/errors and respects row rules even for a previously captured update callback', async () => {
    const { edit, cell, columns, validate, save } = setup()
    edit.start(source)
    edit.getCell(cell(0))!.onChange('')
    expect(await edit.save(1)).toBeUndefined()
    expect(validate).toHaveBeenCalledOnce()
    expect(save).not.toHaveBeenCalled()
    expect(edit.getCell(cell(0))!.error).toBe('Name is required')
    const old = edit.getCell(cell(2))!
    edit.setDraft(1, { amount: 0 })
    old.onChange(99)
    expect(edit.getDraft(1)?.amount).toBe(0)
    columns[0].editor = { readonly: true }
    expect(edit.getCell(cell(0))).toBeUndefined()
    old.onChange(100)
    expect(edit.getDraft(1)?.amount).toBe(0)
  })
  it('applies linked fields in the same draft update and supports registered custom editors', () => {
    const { edit, cell, columns } = setup()
    columns[0].editor = { valueType: 'person', onValueChange: () => ({ amount: 7 }) }
    edit.start(source)
    const context = edit.getCell(cell(0))!
    expect(context.valueType).toBe('person')
    context.onChange('Linked')
    expect(edit.getDraft(1)).toMatchObject({ profile: { name: 'Linked' }, amount: 7 })
  })
  it('retains dictionary selected labels while partial options change', () => {
    const options = ref([{ value: 2, label: 'Another' }])
    const { edit, cell, columns } = setup()
    columns[2].editor = {
      dictionary: {
        options,
        valueEnum: ref(new Map([[3, { text: 'Selected' }]])),
        loading: ref(false),
        error: ref(null),
        search: vi.fn().mockResolvedValue(true),
      },
    }
    edit.start(source)
    expect(edit.getCell(cell(2))?.options).toContainEqual({ value: 3, label: 'Selected' })
  })
  it('derives host options from the same valueEnum while retaining primitive keys', () => {
    const { edit, cell, columns } = setup()
    columns[2].valueEnum = new Map<string | number, string | { text: string; status: 'success' }>([
      [3, { text: 'Three', status: 'success' }],
      ['3', 'String three'],
    ])
    edit.start(source)
    expect(edit.getCell(cell(2))?.options).toEqual([
      { value: 3, label: 'Three', status: 'success' },
      { value: '3', label: 'String three' },
    ])
  })
  it('accepts a dictionary after Vue deeply unwraps a reactive column configuration', () => {
    const columns = ref([
      {
        dataIndex: 'amount',
        editor: {
          dictionary: {
            options: ref([{ value: 3, label: 'Three' }]),
            valueEnum: ref(new Map([[3, { text: 'Three' }]])),
            loading: ref(false),
            error: ref(null),
            search: vi.fn().mockResolvedValue(true),
          },
        },
      },
    ])
    const { edit } = setup({ columns })
    edit.start(source)
    const column: ColumnType<Row> = columns.value[0]
    const field = edit.getCell({ column, record: source })
    expect(field?.options).toEqual([{ value: 3, label: 'Three' }])
    expect(field?.loading).toBe(false)
  })
})

describe('click-triggered cell editing', () => {
  interface UserRow {
    id: number
    name: string
    email: string
    note?: string
    'profile.name'?: string
    profile?: { name: string }
  }

  function setupClickEdit(
    initialRows: UserRow[],
    columns: MaybeRefOrGetter<ColumnType<UserRow>[]>,
    extra: Record<string, unknown> = {},
  ) {
    const scope = effectScope()
    scopes.push(scope)
    const dataSource = ref<UserRow[]>(initialRows)
    const onSave = vi.fn((draft: UserRow) => draft)
    const onCancel = vi.fn(() => true)
    const edit = scope.run(() =>
      useTableEditable<UserRow>({
        rowKey: 'id',
        trigger: 'click',
        mode: 'multiple',
        columns,
        controls: { text: () => null },
        dataSource,
        onChange: (records) => {
          dataSource.value = records
        },
        onSave,
        ...extra,
      }),
    )!
    return { edit, dataSource, onSave, onCancel }
  }

  it('scopes validation to the active column in commitCell while keeping validateAll and save full-row', async () => {
    const columns: ColumnType<UserRow>[] = [
      {
        key: 'name',
        dataIndex: 'name',
        editor: { validate: (v) => (String(v ?? '').trim() ? undefined : 'Name required') },
      },
      {
        key: 'email',
        dataIndex: 'email',
        editor: {
          validate: (v) => (String(v ?? '').includes('@') ? undefined : 'Invalid email'),
        },
      },
    ]
    const { edit, dataSource, onSave } = setupClickEdit(
      [{ id: 1, name: 'Alice', email: 'broken-email' }],
      columns,
    )

    expect(await edit.startCell(dataSource.value[0], columns[0])).toBe(true)
    edit.getCell({ record: dataSource.value[0], column: columns[0] })!.onChange('Bob')

    // validateAll still catches the invalid email on the same row.
    const all = await edit.validateAll()
    expect(all.valid).toBe(false)
    expect(all.errors.get(1)?.fields).toEqual({ email: 'Invalid email' })

    // commitCell only validates the active name column, so saving name succeeds.
    expect(await edit.commitCell(1, columns[0])).toBe(true)
    expect(onSave).toHaveBeenCalledOnce()
    expect(dataSource.value[0].name).toBe('Bob')
    expect(edit.activeCells.value.size).toBe(0)
  })

  it('compares full baseline draft including linked updates and preserves borrowed drafts on cancel/no-op', async () => {
    const columns: ColumnType<UserRow>[] = [
      {
        key: 'name',
        dataIndex: 'name',
        editor: {
          onValueChange: () => ({ note: 'linked-change' }),
        },
      },
      { key: 'email', dataIndex: 'email', editor: {} },
    ]
    const { edit, dataSource, onSave } = setupClickEdit(
      [{ id: 1, name: 'Alice', email: 'a@b.com', note: 'init' }],
      columns,
    )

    // No change -> exits cleanly without calling onSave.
    expect(await edit.startCell(dataSource.value[0], columns[0])).toBe(true)
    expect(await edit.commitCell(1, columns[0])).toBe(true)
    expect(onSave).not.toHaveBeenCalled()
    expect(edit.isEditing(1)).toBe(false)

    // Field changed and reverted, but onValueChange mutated note -> must still call onSave.
    expect(await edit.startCell(dataSource.value[0], columns[0])).toBe(true)
    const field = edit.getCell({ record: dataSource.value[0], column: columns[0] })!
    field.onChange('Temp')
    field.onChange('Alice')
    expect(await edit.commitCell(1, columns[0])).toBe(true)
    expect(onSave).toHaveBeenCalledOnce()
    expect(dataSource.value[0].note).toBe('linked-change')

    // Borrowed draft (row already editing before startCell): cancelling cell restores baseline without dropping draft.
    edit.start(dataSource.value[0])
    edit.setDraft(1, { email: 'pre-edited@b.com' })
    expect(await edit.startCell(dataSource.value[0], columns[0])).toBe(true)
    edit.getCell({ record: dataSource.value[0], column: columns[0] })!.onChange('DraftOnly')
    expect(await edit.cancelCell(1, columns[0])).toBe(true)
    expect(edit.isEditing(1)).toBe(true)
    expect(edit.getDraft(1)?.email).toBe('pre-edited@b.com')
    expect(edit.getDraft(1)?.name).toBe('Alice')
    expect(edit.activeCells.value.size).toBe(0)
  })

  it('keeps active cell when onCancel rejects an unchanged exit', async () => {
    const columns: ColumnType<UserRow>[] = [{ key: 'name', dataIndex: 'name', editor: {} }]
    const { edit, dataSource } = setupClickEdit(
      [{ id: 1, name: 'Alice', email: 'a@b.com' }],
      columns,
      {
        onCancel: () => false,
      },
    )

    expect(await edit.startCell(dataSource.value[0], columns[0])).toBe(true)
    expect(await edit.commitCell(1, columns[0])).toBe(false)
    expect(edit.activeCells.value.has(1)).toBe(true)
    expect(edit.isEditing(1)).toBe(true)
  })

  it('shares in-flight commit when switching cells and skips repeated blur commits after failure', async () => {
    let releaseSave!: (accept: boolean) => void
    let saveCalls = 0
    const columns: ColumnType<UserRow>[] = [
      { key: 'name', dataIndex: 'name', editor: {} },
      { key: 'email', dataIndex: 'email', editor: {} },
    ]
    const { edit, dataSource } = setupClickEdit(
      [{ id: 1, name: 'Alice', email: 'a@b.com' }],
      columns,
      {
        onSave: (draft: UserRow) => {
          saveCalls++
          return new Promise<UserRow | false>((resolve) => {
            releaseSave = (accept) => resolve(accept ? draft : false)
          })
        },
      },
    )

    expect(await edit.startCell(dataSource.value[0], columns[0])).toBe(true)
    const nameCell = edit.getCell({ record: dataSource.value[0], column: columns[0] })!
    nameCell.onChange('Bob')

    // Blur starts saving; clicking email immediately waits for the same promise and activates email once saved.
    nameCell.cellEdit!.commit('blur')
    const switchPromise = edit.startCell(dataSource.value[0], columns[1])
    await vi.waitFor(() => expect(saveCalls).toBe(1))
    releaseSave(true)
    expect(await switchPromise).toBe(true)
    expect(saveCalls).toBe(1)
    expect(edit.activeCells.value.get(1)?.columnKey).toBe('email')

    // Failing save (returning false) stays open without fake error, ignores repeated blur, allows explicit retry.
    const emailCell = edit.getCell({ record: dataSource.value[0], column: columns[1] })!
    emailCell.onChange('bob@b.com')
    emailCell.cellEdit!.commit('blur')
    await vi.waitFor(() => expect(saveCalls).toBe(2))
    releaseSave(false)
    await vi.waitFor(() => expect(edit.savingKeys.value.has(1)).toBe(false))
    expect(edit.activeCells.value.get(1)?.columnKey).toBe('email')
    expect(edit.getCell({ record: dataSource.value[0], column: columns[1] })?.error).toBeUndefined()

    // Repeated blur without editing must not re-fire onSave.
    emailCell.cellEdit!.commit('blur')
    await Promise.resolve()
    await Promise.resolve()
    expect(saveCalls).toBe(2)

    // Explicit Enter retry re-submits.
    const retryPromise = edit.commitCell(1, columns[1])
    await vi.waitFor(() => expect(saveCalls).toBe(3))
    releaseSave(true)
    expect(await retryPromise).toBe(true)
    expect(edit.activeCells.value.size).toBe(0)
  })

  it('distinguishes literal dotted keys, nested paths and duplicate dataIndex columns, and checks disabled in canEditCell', async () => {
    const columns: ColumnType<UserRow>[] = [
      { dataIndex: 'profile.name', editor: {} },
      { dataIndex: ['profile', 'name'], editor: {} },
      { key: 'name-a', dataIndex: 'name', editor: {} },
      { key: 'name-b', dataIndex: 'name', editor: { disabled: true } },
    ]
    const row: UserRow = {
      id: 1,
      name: 'Alice',
      email: 'a@b.com',
      'profile.name': 'Literal',
      profile: { name: 'Nested' },
    }
    const { edit } = setupClickEdit([row], columns)

    expect(edit.canEditCell({ record: row, column: columns[2] })).toBe(true)
    expect(edit.canEditCell({ record: row, column: columns[3] })).toBe(false)

    expect(await edit.startCell(row, columns[0])).toBe(true)
    expect(edit.getCell({ record: row, column: columns[0] })).toBeDefined()
    expect(edit.getCell({ record: row, column: columns[1] })).toBeUndefined()
  })

  const clickColumns: ColumnType<UserRow>[] = [
    { key: 'name', dataIndex: 'name', editor: {} },
    { key: 'email', dataIndex: 'email', editor: {} },
  ]
  const user = { id: 1, name: 'Alice', email: 'broken' }

  it('validates the same keyed field with its replacement rule and equivalent path', async () => {
    const oldRule = vi.fn()
    const newRule = vi.fn(() => 'New rule failed')
    const name = { key: 'name', dataIndex: 'name', editor: { validate: oldRule } }
    const columns = shallowRef<ColumnType<UserRow>[]>([name])
    const { edit, onSave } = setupClickEdit([user], columns)
    await edit.startCell(user, name)

    const replacement = { ...name, dataIndex: ['name'], editor: { validate: newRule } }
    columns.value = [replacement]
    const field = edit.getCell({ record: user, column: replacement })!
    field.onChange('Bob')
    expect(await edit.commitCell(1)).toBe(false)
    expect(newRule).toHaveBeenCalledWith('Bob', expect.objectContaining({ column: replacement }))
    expect(oldRule).not.toHaveBeenCalled()
    expect(edit.errors.value.get(1)?.fields).toEqual({ name: 'New rule failed' })
    expect(edit.getDraft(1)?.name).toBe('Bob')
    expect(onSave).not.toHaveBeenCalled()

    const acceptingRule = vi.fn()
    const email = clickColumns[1]
    columns.value = [{ ...name, editor: { validate: acceptingRule } }, email]
    expect(await edit.startCell(user, email)).toBe(true)
    expect(acceptingRule).toHaveBeenCalledOnce()
    expect(onSave).toHaveBeenCalledOnce()
  })

  it('distinguishes implicit column keys for a scalar and a singleton path to the same field', async () => {
    const scalar = { dataIndex: 'name', editor: { validate: vi.fn(() => 'Wrong column') } }
    const path = { dataIndex: ['name'], editor: { validate: vi.fn() } }
    const { edit, onSave } = setupClickEdit([user], [scalar, path])
    await edit.startCell(user, path)

    expect(edit.activeCells.value.get(1)?.columnKey).toBe('path:["name"]')
    expect(edit.getCell({ record: user, column: scalar })).toBeUndefined()
    edit.getCell({ record: user, column: path })!.onChange('Bob')
    expect(await edit.commitCell(1)).toBe(true)
    expect(scalar.editor.validate).not.toHaveBeenCalled()
    expect(path.editor.validate).toHaveBeenCalledOnce()
    expect(onSave).toHaveBeenCalledOnce()
  })

  it.each(['column', 'editor', 'editor set to false'])(
    'cancels cell commits and preserves borrowed row drafts when the %s is removed',
    async (removed) => {
      const [name, email] = clickColumns
      const columns = shallowRef<ColumnType<UserRow>[]>(clickColumns)
      const other = { ...user, id: 2 }
      const { edit, onSave, dataSource } = setupClickEdit([user, other], columns)
      edit.start(other)
      edit.setDraft(2, { email: 'in-progress' })
      for (const record of [user, other]) {
        await edit.startCell(record, name)
        edit.getCell({ record, column: name })!.onChange('Bob')
      }
      const replacement = { ...name, editor: removed === 'editor' ? undefined : (false as const) }
      columns.value = removed === 'column' ? [email] : [replacement, email]

      expect(await edit.commitCell(1)).toBe(true)
      expect(await edit.commitCell(2)).toBe(true)
      expect(onSave).not.toHaveBeenCalled()
      expect(edit.activeCells.value.size).toBe(0)
      expect(edit.getDraft(1)).toBeUndefined()
      expect(edit.getDraft(2)).toEqual({ ...other, email: 'in-progress' })
      expect(dataSource.value).toEqual([user, other])
    },
  )

  it.each(['commit', 'switch'])(
    'discards an edit when its key is rebound from a literal field to a nested path (%s)',
    async (action) => {
      const row = { ...user, 'profile.name': 'Literal', profile: { name: 'Nested' } }
      const name = { key: 'label', dataIndex: 'profile.name', editor: {} }
      const nested = { ...name, dataIndex: ['profile', 'name'], editor: { validate: vi.fn() } }
      const columns = shallowRef<ColumnType<UserRow>[]>([name])
      const { edit, onSave } = setupClickEdit([row], columns, { dataSource: undefined })
      await edit.startCell(row, name)
      edit.getCell({ record: row, column: name })!.onChange('')
      const displayed = edit.records.value[0]
      columns.value = [nested]
      expect(edit.getCell({ record: displayed, column: nested })).toBeUndefined()

      if (action === 'commit') {
        expect(await edit.commitCell(1)).toBe(true)
        expect(edit.activeCells.value.size).toBe(0)
      } else {
        expect(await edit.startCell(displayed, nested)).toBe(true)
        expect(edit.getCell({ record: displayed, column: nested })?.value).toBe('Nested')
        expect(edit.getDraft(1)).toEqual(row)
      }
      expect(onSave).not.toHaveBeenCalled()
      expect(nested.editor.validate).not.toHaveBeenCalled()
    },
  )

  it.each([false, true])(
    'switches using the accepted record without a controlled source (prior blur %s)',
    async (blur) => {
      const onSave = vi.fn((draft: UserRow) => ({ ...draft, name: draft.name.toUpperCase() }))
      const { edit } = setupClickEdit([user], clickColumns, { dataSource: undefined, onSave })
      await edit.startCell(user, clickColumns[0])
      const first = edit.getCell({ record: user, column: clickColumns[0] })!
      first.onChange('Bob')
      if (blur) first.cellEdit!.commit('blur')

      expect(await edit.startCell(user, clickColumns[1])).toBe(true)
      expect(edit.getDraft(1)?.name).toBe('BOB')
      edit.getCell({ record: user, column: clickColumns[1] })!.onChange('bob@example.com')
      await edit.commitCell(1)
      expect(onSave.mock.lastCall?.[0]).toEqual({ id: 1, name: 'BOB', email: 'bob@example.com' })
    },
  )

  it('moves the next cell to the accepted key of a newly persisted row', async () => {
    const { edit } = setupClickEdit([], clickColumns, {
      onSave: (draft: UserRow) => ({ ...draft, id: 12 }),
    })
    const added = { ...user, id: -1 }
    edit.add(added)
    await edit.startCell(added, clickColumns[0])
    edit.getCell({ record: added, column: clickColumns[0] })!.onChange('Bob')

    expect(await edit.startCell(added, clickColumns[1])).toBe(true)
    expect(edit.records.value).toEqual([{ ...user, id: 12, name: 'Bob' }])
    expect([...edit.activeCells.value.keys()]).toEqual([12])
    expect(edit.getOriginal(12)?.name).toBe('Bob')
  })

  it('includes the remaining fields when a row save joins an asynchronous cell validation', async () => {
    let finishValidation!: () => void
    const name = vi.fn(
      () =>
        new Promise<void>((done) => {
          finishValidation = done
        }),
    )
    const email = vi.fn(() => 'Invalid email')
    const columns: ColumnType<UserRow>[] = [
      { ...clickColumns[0], editor: { validate: name } },
      { ...clickColumns[1], editor: { validate: email } },
    ]
    const { edit, onSave } = setupClickEdit([user], columns)
    await edit.startCell(user, columns[0])
    const cell = edit.getCell({ record: user, column: columns[0] })!
    cell.onChange('Bob')
    cell.cellEdit!.commit('blur')
    const saving = edit.save(1)
    expect(edit.save(1)).toBe(saving)
    finishValidation()

    expect(await saving).toBeUndefined()
    expect(name).toHaveBeenCalledOnce()
    expect(email).toHaveBeenCalledOnce()
    expect(onSave).not.toHaveBeenCalled()
    expect(edit.errors.value.get(1)?.fields).toEqual({ email: 'Invalid email' })
    expect(edit.isEditing(1)).toBe(true)
  })

  it.each([false, true])(
    'finishes all joined column checks before the row rule (valid email %s)',
    async (validEmail) => {
      let release!: () => void
      const calls: string[] = []
      const name = () =>
        new Promise<void>((resolve) => {
          calls.push('name')
          release = resolve
        })
      const email = () => {
        calls.push('email')
        return validEmail ? undefined : 'Invalid email'
      }
      const columns = [
        { ...clickColumns[0], editor: { validate: name } },
        { ...clickColumns[1], editor: { validate: email } },
      ]
      const { edit, onSave } = setupClickEdit([user], columns, {
        validate() {
          calls.push('row')
          if (!validEmail) throw new Error('Host form rejected the email')
        },
      })
      await edit.startCell(user, columns[0])
      edit.getCell({ record: user, column: columns[0] })!.onChange('Bob')
      const committing = edit.commitCell(1)
      const saving = edit.save(1)
      release()
      expect(await committing).toBe(validEmail)
      expect(Boolean(await saving)).toBe(validEmail)
      expect(calls).toEqual(validEmail ? ['name', 'email', 'row'] : ['name', 'email'])
      expect(onSave).toHaveBeenCalledTimes(validEmail ? 1 : 0)
      if (!validEmail) expect(edit.errors.value.get(1)?.fields).toEqual({ email: 'Invalid email' })
    },
  )

  it('reports remaining field errors if a row caller joins a running business validator', async () => {
    let rejectRow!: (error: Error) => void
    const validate = vi.fn(
      () =>
        new Promise<void>((_resolve, reject) => {
          rejectRow = reject
        }),
    )
    const email = vi.fn(() => 'Invalid email')
    const columns = [clickColumns[0], { ...clickColumns[1], editor: { validate: email } }]
    const { edit, onSave } = setupClickEdit([user], columns, { validate })
    await edit.startCell(user, columns[0])
    edit.setDraft(1, { name: 'Bob' })
    const committing = edit.commitCell(1)
    await vi.waitFor(() => expect(validate).toHaveBeenCalledOnce())
    const saving = edit.save(1)
    rejectRow(new Error('Host form rejected'))
    expect(await committing).toBe(false)
    expect(await saving).toBeUndefined()
    expect(email).toHaveBeenCalledOnce()
    expect(edit.errors.value.get(1)?.fields).toEqual({ email: 'Invalid email' })
    expect(validate).toHaveBeenCalledOnce()
    expect(onSave).not.toHaveBeenCalled()
  })

  it('validates a late row save while publishing an already submitted new cell with its accepted key', async () => {
    let finishSave!: () => void
    const onSave = vi.fn(
      (draft: UserRow) =>
        new Promise<UserRow>((done) => {
          finishSave = () => done({ ...draft, id: 12 })
        }),
    )
    const email = vi.fn(() => 'Invalid email')
    const columns = [clickColumns[0], { ...clickColumns[1], editor: { validate: email } }]
    const { edit, dataSource } = setupClickEdit([], columns, { onSave })
    const added = { ...user, id: -1 }
    edit.add(added)
    await edit.startCell(added, columns[0])
    edit.getCell({ record: added, column: columns[0] })!.onChange('Bob')
    const cellSave = edit.commitCell(-1)
    await vi.waitFor(() => expect(onSave).toHaveBeenCalledOnce())
    const rowSave = edit.save(-1)
    expect(edit.save(-1)).toBe(rowSave)
    finishSave()

    expect(await rowSave).toBeUndefined()
    expect(await cellSave).toBe(true)
    expect(email).toHaveBeenCalledOnce()
    expect(onSave).toHaveBeenCalledOnce()
    expect(dataSource.value).toEqual([{ ...user, id: 12, name: 'Bob' }])
    expect(edit.newRecords.value).toEqual([])
    expect(edit.errors.value.get(12)?.fields).toEqual({ email: 'Invalid email' })
  })

  it('invalidates a pending switch when the dataset is reset', async () => {
    const { edit, dataSource } = setupClickEdit([user], clickColumns)
    await edit.startCell(user, clickColumns[0])
    const switching = edit.startCell(user, clickColumns[1])
    edit.reset()
    dataSource.value = []

    expect(await switching).toBe(false)
    expect(edit.activeCells.value.size).toBe(0)
    expect(edit.records.value).toEqual([])
  })

  it('keeps a reopened session when an earlier cancellation of the same cell completes', async () => {
    const { edit } = setupClickEdit([user], clickColumns, { mode: 'single' })
    await edit.startCell(user, clickColumns[0])
    const staleCell = edit.getCell({ record: user, column: clickColumns[0] })!
    const cancelling = edit.cancel(1)
    const reopening = edit.startCell(user, clickColumns[0])
    expect(await Promise.all([cancelling, reopening])).toEqual([true, true])
    staleCell.onChange('stale')
    staleCell.cellEdit!.commit('blur')
    staleCell.cellEdit!.cancel()

    expect(edit.getDraft(1)?.name).toBe('Alice')
    expect(edit.activeCells.value.get(1)?.columnKey).toBe('name')
    expect(await edit.startCell({ ...user, id: 2 }, clickColumns[0])).toBe(true)
  })

  it('returns the original in-flight promise for repeated manual saves', async () => {
    const { edit, onSave } = setupClickEdit([user], clickColumns, { trigger: 'manual' })
    edit.start(user)
    const first = edit.save(1)
    expect(edit.save(1)).toBe(first)
    expect(await first).toEqual(user)
    expect(onSave).toHaveBeenCalledOnce()
  })
})

describe('pending click-edit transitions', () => {
  interface VersionedRow {
    id: number
    version: number
    name: string
    note: string
  }

  const row: VersionedRow = { id: 1, version: 1, name: 'Initial', note: '' }
  const columns: ColumnType<VersionedRow>[] = [
    { dataIndex: 'name', editor: {} },
    { dataIndex: 'note', editor: {} },
  ]
  const [name, note] = columns
  const config = { rowKey: 'id', trigger: 'click', controls: {}, columns } as const

  it('saves a draft committed synchronously by a records watcher', async () => {
    const onSave = vi.fn((draft: VersionedRow) => draft)
    const edit = useTableEditable<VersionedRow>({ ...config, onSave })
    await edit.startCell(row, name)
    let saving: Promise<boolean> | undefined
    const stop = watch(
      edit.records,
      (records) => {
        if (records[0]?.name === 'Changed') saving = edit.commitCell(row.id)
      },
      { flush: 'sync' },
    )
    try {
      edit.setDraft(row.id, { name: 'Changed' })
      expect(await saving).toBe(true)
      expect(onSave.mock.lastCall?.[0].name).toBe('Changed')
    } finally {
      stop()
    }
  })

  it.each([false, true])(
    'reads the parent-normalized row by its accepted key (cached addition %s)',
    async (isNew) => {
      const source = ref<VersionedRow[]>(isNew ? [] : [row])
      const initial = { ...row, id: isNew ? -1 : row.id }
      const onSave = vi.fn((draft: VersionedRow) => ({ ...draft, id: isNew ? 12 : draft.id }))
      const edit = useTableEditable<VersionedRow>({
        ...config,
        dataSource: source,
        onSave,
        onChange(records) {
          source.value = records.map((item) => ({ ...item, version: item.version + 1 }))
        },
      })
      if (isNew) edit.add(initial)
      await edit.startCell(initial, name)
      edit.setDraft(initial.id, { name: 'Changed' })
      expect(await edit.startCell(initial, note)).toBe(true)

      const accepted = source.value[0]
      expect(accepted.version).toBe(2)
      expect(edit.getDraft(accepted.id)).toEqual(accepted)
      edit.setDraft(accepted.id, { note: 'Second cell' })
      await edit.commitCell(accepted.id)
      expect(onSave.mock.lastCall?.[0]).toEqual({ ...accepted, note: 'Second cell' })
    },
  )

  it.each([false, true])(
    'cancelAll invalidates queued activation (changed cell %s)',
    async (changed) => {
      const edit = useTableEditable<VersionedRow>(config)
      await edit.startCell(row, name)
      if (changed) edit.setDraft(row.id, { name: 'Changed' })
      const committing = changed ? edit.commitCell(row.id) : undefined
      const switching = edit.startCell(row, note)
      expect(await edit.cancelAll()).toEqual(changed ? [true] : [])
      if (committing) expect(await committing).toBe(false)
      expect(await switching).toBe(false)
      expect(edit.activeCells.value.size).toBe(0)
      expect(edit.editableKeys.value).toEqual([])
      expect(await edit.startCell(row, note)).toBe(true)
    },
  )

  it.each(['Corrected', 'Submitted'])(
    'retries the current draft after setDraft aborts submission (%s)',
    async (value) => {
      let finish!: () => void
      const pending = new Promise<void>((done) => {
        finish = done
      })
      const onSave = vi
        .fn((draft: VersionedRow) => Promise.resolve(draft))
        .mockImplementationOnce(async (draft) => {
          await pending
          return draft
        })
      const edit = useTableEditable<VersionedRow>({ ...config, onSave })
      await edit.startCell(row, name)
      edit.setDraft(row.id, { name: 'Submitted' })
      const saving = edit.commitCell(row.id)
      await vi.waitFor(() => expect(onSave).toHaveBeenCalledOnce())
      edit.setDraft(row.id, { name: value })
      finish()
      expect(await saving).toBe(false)
      expect(edit.errors.value.size).toBe(0)
      expect(await edit.startCell(row, note)).toBe(true)
      expect(onSave).toHaveBeenCalledTimes(2)
      expect(onSave.mock.lastCall?.[0].name).toBe(value)
    },
  )
})
