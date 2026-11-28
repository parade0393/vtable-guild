import { useTableEditable } from '../composables/useTableEditable'
import type { TableColumnEditor, UseTableEditableOptions } from './editable'
import type { TableControlContext, TableControls } from './controls'

interface Row {
  id: number
  profile: { name: string }
  amount: number
}
export const editorContract: TableColumnEditor<Row> = {
  disabled: ({ draft, original }) => draft.amount === 0 || original?.amount === 0,
  onValueChange: () => ({ amount: 1 }),
  validate: async (value, { signal }) => (signal.aborted || value ? undefined : 'Required'),
}
export const controlsContract: TableControls = {
  text: ({ value }: TableControlContext) => String(value ?? ''),
}
export const editableOptionsContract: UseTableEditableOptions<Row> = {
  rowKey: 'id',
  trigger: 'click',
  layout: 'flow',
  errorPlacement: 'tooltip',
  controls: controlsContract,
  columns: [{ dataIndex: ['profile', 'name'], editor: editorContract }],
  createRecord: () => ({ id: -1, profile: { name: '' }, amount: 1 }),
}
export function editableContract() {
  const edit = useTableEditable(editableOptionsContract)
  const _original: Row | undefined = edit.getOriginal(1)
  const _validation = edit.validateAll()
  const _canEdit: boolean = edit.canEditCell({
    record: { id: 1, profile: { name: 'A' }, amount: 1 },
    column: { dataIndex: 'amount', editor: {} },
  })
  const _startCell: Promise<boolean> = edit.startCell(
    { id: 1, profile: { name: 'A' }, amount: 1 },
    { dataIndex: 'amount', editor: {} },
  )
  const _commitCell: Promise<boolean> = edit.commitCell(1)
  const _cancelCell: Promise<boolean> = edit.cancelCell(1)
  const _field = edit.getCell({
    record: { id: 1, profile: { name: 'A' }, amount: 1 },
    column: { dataIndex: 'amount', editor: {} },
  })
  const _layout: 'stable' | 'flow' = edit.layout
  const _errorPlacement: 'inline' | 'tooltip' = edit.errorPlacement
  const _rendered = edit.renderEditor(
    {
      record: { id: 1, profile: { name: 'A' }, amount: 1 },
      column: { dataIndex: 'amount', editor: {} },
      value: 1,
      text: 1,
      index: 0,
      renderIndex: 0,
    },
    { editSizer: 'opacity-0' },
    { layout: 'stable', errorPlacement: 'inline', sizer: (cell) => cell.record.amount },
  )
  void [_layout, _errorPlacement, _rendered]
  void [_original, _validation, _canEdit, _startCell, _commitCell, _cancelCell, _field]
  const _invalid: UseTableEditableOptions<Row> = {
    // @ts-expect-error Row keys must belong to the business record.
    rowKey: 'missing',
    columns: [],
    controls: controlsContract,
  }
  void _invalid
}
