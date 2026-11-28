<script setup lang="ts">
import { computed, h, inject, ref } from 'vue'
import {
  DatePicker,
  Input as AntInput,
  InputNumber,
  Select as AntSelect,
  TimePicker,
} from 'ant-design-vue'
import {
  ElConfigProvider,
  ElDatePicker,
  ElInput,
  ElInputNumber,
  ElOption,
  ElSelect,
  ElTimePicker,
} from 'element-plus'
import 'element-plus/es/components/date-picker/style/css'
import 'element-plus/es/components/input/style/css'
import 'element-plus/es/components/input-number/style/css'
import 'element-plus/es/components/select/style/css'
import 'element-plus/es/components/time-picker/style/css'
import {
  VTable,
  VTableEditCell,
  VTableEditShell,
  VTableGuildConfigProvider,
  createAntdvTableControls,
  createElementPlusTableControls,
  useTableEdit,
  useTableEditable,
} from '@vtable-guild/vtable-guild'
import type {
  ColumnsType,
  ColumnType,
  TableControlContext,
  TableControls,
  VTableGuildCssMode,
} from '@vtable-guild/vtable-guild'
import '@vtable-guild/vtable-guild/css/style'
import { PLAYGROUND_CONTEXT_KEY } from '../playgroundContext'

interface Row {
  id: number
  name: string
  desc: string
  team: string
  score: number | undefined
  email: string
  note: string
}

type ColumnId = 'name' | 'desc' | 'team' | 'score' | 'email' | 'note'

interface LayoutCase {
  id: string
  title: string
  desc: string
  trigger: 'click' | 'manual'
  columns: ColumnId[]
  /** Per-column overrides on top of the shared column definitions. */
  overrides?: Partial<Record<ColumnId, Partial<ColumnType<Row>>>>
  scroll?: { x?: number; y?: number }
  /** Container width in px; unset means the full page width. */
  width?: number
  rows?: () => Row[]
  canAdd?: boolean
}

const LONG_TEXT =
  '这是一段比较长的描述文本，用来把自动布局下的这一列撑宽，进入编辑后控件的固有宽度比它小得多'
const LONG_WORD = 'an-extremely-long-unbreakable-identifier-0123456789-abcdefghijklmnopqrstuvwxyz'

function createRows(): Row[] {
  return [
    {
      id: 1,
      name: '林一',
      desc: LONG_TEXT,
      team: '研发',
      score: 86,
      email: 'lin.yi.with.a.very.long.mailbox.name@example-company.com',
      note: '第一行\n第二行',
    },
    {
      id: 2,
      name: '欧阳明日',
      desc: '短描述',
      team: '设计',
      score: 72,
      email: 'ou@example.com',
      note: '备注',
    },
    { id: 3, name: '周三', desc: '', team: '测试', score: undefined, email: '', note: '' },
  ]
}

const definitions: Record<ColumnId, ColumnType<Row>> = {
  name: {
    key: 'name',
    dataIndex: 'name',
    title: '姓名',
    editor: { validate: (value) => (String(value ?? '').trim() ? undefined : '姓名不能为空') },
  },
  desc: { key: 'desc', dataIndex: 'desc', title: '描述', editor: {} },
  team: {
    key: 'team',
    dataIndex: 'team',
    title: '团队',
    valueEnum: { 设计: { text: '设计' }, 研发: { text: '研发' }, 测试: { text: '测试' } },
    editor: {},
  },
  score: {
    key: 'score',
    dataIndex: 'score',
    title: '得分',
    valueType: 'digit',
    editor: {
      validate: (value) =>
        Number(value) >= 0 && Number(value) <= 100 ? undefined : '范围为 0–100',
    },
  },
  email: { key: 'email', dataIndex: 'email', title: '邮箱', editor: {} },
  note: {
    key: 'note',
    dataIndex: 'note',
    title: '备注（多行）',
    // 自己注册的 3 行文本框，用来观察高于一行的控件；内置的 textarea 见场景 11。
    editor: { valueType: 'tallText' },
  },
}

// 展示时保留文本里的换行；编辑时的占位层继承这个样式，所以行高仍然对得上。
const keepLineBreaks = () => ({ style: { whiteSpace: 'pre-line' } })

// 给多行文本一条容易触发的校验，用来观察文本框在报错状态下的布局。
const multilineEditor = {
  valueType: 'textarea',
  validate: (value: unknown) =>
    String(value ?? '').length <= 120 ? undefined : '描述不超过 120 个字',
}

const cases: LayoutCase[] = [
  {
    id: 'click-auto',
    title: '1. 点击模式，auto 布局',
    desc: '点击任意单元格。列宽不应重新分配，行高不应变化。',
    trigger: 'click',
    columns: ['name', 'desc', 'team', 'score'],
  },
  {
    id: 'row-auto',
    title: '2. 行编辑模式，auto 布局，多行同时编辑',
    desc: '点击「编辑全部」。列宽和行高都不应变化。',
    trigger: 'manual',
    columns: ['name', 'desc', 'team', 'score'],
  },
  {
    id: 'fixed',
    title: '3. fixed 布局（scroll.x）',
    desc: '列宽由 fixed 布局锁定，只观察行高。',
    trigger: 'click',
    columns: ['name', 'desc', 'team', 'score'],
    overrides: { name: { width: 160 }, desc: { width: 420 }, team: { width: 160 } },
    scroll: { x: 900 },
  },
  {
    id: 'dual',
    title: '4. 双表模式（scroll.y）',
    desc: '表头和表体是两张表，进入编辑后两者的列仍应对齐。',
    trigger: 'manual',
    columns: ['name', 'desc', 'team', 'score'],
    scroll: { y: 200 },
  },
  {
    id: 'ellipsis',
    title: '5. 省略列 + 编辑器',
    desc: '邮箱列开启省略。控件上下不应被裁掉。',
    trigger: 'click',
    columns: ['name', 'email', 'score'],
    overrides: { email: { ellipsis: true, width: 220 } },
  },
  {
    id: 'copyable',
    title: '6. 可复制列 + 编辑器',
    desc: '邮箱列可复制。第三行邮箱为空，控件宽度不应塌成 0。',
    trigger: 'manual',
    columns: ['name', 'email', 'score'],
    overrides: { email: { copyable: true } },
  },
  {
    id: 'errors',
    title: '7. 校验错误',
    desc: '点击「编辑全部」，清空姓名、把得分改成 200，再点「保存全部」。',
    trigger: 'manual',
    columns: ['name', 'team', 'score'],
  },
  {
    id: 'empty-new',
    title: '8. 空值单元格和新增行',
    desc: '所有值为空。点击「新增一行」，新行行高应与保存后的行一致。',
    trigger: 'manual',
    columns: ['name', 'desc', 'score'],
    rows: () => [
      { id: 1, name: '', desc: '', team: '', score: undefined, email: '', note: '' },
      { id: 2, name: '有值', desc: '', team: '', score: 1, email: '', note: '' },
    ],
    canAdd: true,
  },
  {
    id: 'tall',
    title: '9. 高控件（多行文本框）',
    desc: '控件高于一行文本时行被撑高，属预期；控件距行边缘保持最小间隙。',
    trigger: 'click',
    columns: ['name', 'note', 'score'],
  },
  {
    id: 'wrap',
    title: '11. 换行文本 + 内置 textarea',
    desc: '描述列用内置的 textarea 控件。展示时换成几行，编辑框就有几行高；列宽和行高不变。回车换行，Ctrl+Enter 提交。列上用 customCell 设了 white-space: pre-line，保存后的换行照原样显示。',
    trigger: 'click',
    columns: ['name', 'desc', 'team', 'score'],
    overrides: {
      name: { width: 160 },
      desc: { width: 300, editor: multilineEditor, customCell: keepLineBreaks },
      team: { width: 160 },
    },
    scroll: { x: 780 },
  },
  {
    id: 'wrap-row',
    title: '12. 换行文本 + 内置 textarea，行编辑',
    desc: '点击「编辑全部」或「新增一行」。描述为空的行里，文本框和单行输入框一样高。',
    trigger: 'manual',
    columns: ['name', 'desc', 'score'],
    overrides: {
      name: { width: 140 },
      desc: { editor: multilineEditor, customCell: keepLineBreaks },
      // 数字输入框自身的内边距和加减按钮要占位，列宽不能只按展示的两位数字来算。
      score: { width: 130 },
    },
    width: 560,
    canAdd: true,
  },
  {
    id: 'auto-narrow',
    title: '10a. auto 布局，表格总宽受限',
    desc: '容器宽 420px，列被压到接近最小内容宽度。进入编辑前后列宽应一致。',
    trigger: 'click',
    columns: ['name', 'desc', 'team', 'score'],
    width: 420,
  },
  {
    id: 'fixed-longword',
    title: '10b. fixed 布局，超长不可断词',
    desc: '描述是一个不可断的长词。控件应留在单元格内。',
    trigger: 'click',
    columns: ['name', 'desc', 'score'],
    overrides: { name: { width: 120 }, desc: { width: 200 }, score: { width: 120 } },
    scroll: { x: 440 },
    width: 440,
    rows: () => createRows().map((row) => ({ ...row, desc: LONG_WORD })),
  },
]

const context = inject(PLAYGROUND_CONTEXT_KEY)
const element = computed(() => context?.preset.value === 'element-plus')
const cssMode = ref<VTableGuildCssMode>('prebuilt')
const size = ref<'large' | 'middle' | 'small'>('large')
const layout = ref<'stable' | 'flow'>('stable')
const errorPlacement = ref<'inline' | 'tooltip'>('inline')

function tallText(field: TableControlContext) {
  return element.value
    ? h(ElInput, {
        type: 'textarea',
        rows: 3,
        modelValue: field.value as string,
        'onUpdate:modelValue': field.onChange,
        disabled: field.disabled,
      })
    : h(AntInput.TextArea, {
        rows: 3,
        value: field.value as string,
        'onUpdate:value': field.onChange,
        disabled: field.disabled,
      })
}

const controls = computed<TableControls>(() => ({
  ...(element.value
    ? createElementPlusTableControls({
        Input: ElInput,
        Select: ElSelect,
        Option: ElOption,
        InputNumber: ElInputNumber,
        DatePicker: ElDatePicker,
        TimePicker: ElTimePicker,
      })
    : createAntdvTableControls({
        Input: AntInput,
        Select: AntSelect,
        InputNumber,
        DatePicker,
        RangePicker: DatePicker.RangePicker,
        TimePicker,
      })),
  tallText,
}))

// 每个场景独立持有数据和编辑状态，互不影响测量。
const fixtures = cases.map((fixture) => {
  const source = ref<Row[]>((fixture.rows ?? createRows)())
  const columns: ColumnsType<Row> = fixture.columns.map((id) => ({
    ...definitions[id],
    ...fixture.overrides?.[id],
  }))
  let nextId = 100
  const edit = useTableEditable<Row>({
    rowKey: 'id',
    mode: 'multiple',
    trigger: fixture.trigger,
    columns,
    controls,
    dataSource: source,
    onChange: (rows) => (source.value = rows),
    createRecord: () => ({
      id: nextId++,
      name: '',
      desc: '',
      team: '',
      score: undefined,
      email: '',
      note: '',
    }),
  })
  return { ...fixture, tableColumns: columns, source, edit }
})

type Fixture = (typeof fixtures)[number]

function startAll(fixture: Fixture) {
  for (const row of fixture.source.value) fixture.edit.start(row)
}

// 手写控件：useTableEdit + VTableEditShell。
const shellSource = ref<Row[]>(createRows())
const shellColumns: ColumnsType<Row> = [
  { ...definitions.name, editor: undefined },
  { ...definitions.team, editor: undefined },
  { ...definitions.note, editor: undefined },
]
const shellEdit = useTableEdit<Row>({
  rowKey: 'id',
  mode: 'multiple',
  dataSource: shellSource,
  onChange: (rows) => (shellSource.value = rows),
  validate: (draft) => (draft.name.trim() ? undefined : { fields: { name: '姓名不能为空' } }),
})

function shellField(column: ColumnType<Row>) {
  return String(column.dataIndex) as 'name' | 'team' | 'note'
}

function saveAll(fixture: Fixture) {
  for (const key of fixture.edit.editableKeys.value) void fixture.edit.save(key)
}
</script>

<template>
  <VTableGuildConfigProvider :css-mode="cssMode">
    <div class="play-page">
      <section class="play-hero">
        <div>
          <p class="play-kicker">Edit layout stability</p>
          <h1>编辑态布局稳定性</h1>
          <p class="play-summary">
            进入和退出编辑时，列宽不应重新分配，行高不应变化。每个场景一张独立的表，
            测量方法和基线数据见 docs/edit-layout-stability-validation.md。
          </p>
        </div>
      </section>

      <section class="play-case">
        <div class="play-toolbar">
          <label>
            CSS 模式
            <select v-model="cssMode" data-testid="edit-layout-css-mode" class="play-ghost-button">
              <option value="prebuilt">prebuilt</option>
              <option value="tailwind4">Tailwind 4</option>
            </select>
          </label>
          <label>
            尺寸
            <select v-model="size" data-testid="edit-layout-size" class="play-ghost-button">
              <option value="large">large</option>
              <option value="middle">middle</option>
              <option value="small">small</option>
            </select>
          </label>
          <label>
            编辑布局
            <select v-model="layout" data-testid="edit-layout-layout" class="play-ghost-button">
              <option value="stable">stable</option>
              <option value="flow">flow</option>
            </select>
          </label>
          <label>
            错误位置
            <select
              v-model="errorPlacement"
              data-testid="edit-layout-error"
              class="play-ghost-button"
            >
              <option value="inline">inline</option>
              <option value="tooltip">tooltip</option>
            </select>
          </label>
        </div>
      </section>

      <section
        v-for="fixture in fixtures"
        :key="fixture.id"
        class="play-case"
        :data-case="fixture.id"
      >
        <header class="play-case__header">
          <h2>{{ fixture.title }}</h2>
        </header>
        <p class="play-case__desc">{{ fixture.desc }}</p>
        <div v-if="fixture.trigger === 'manual'" class="play-toolbar">
          <button
            type="button"
            class="play-ghost-button"
            data-action="start-all"
            @click="startAll(fixture)"
          >
            编辑全部
          </button>
          <button
            type="button"
            class="play-ghost-button"
            data-action="save-all"
            @click="saveAll(fixture)"
          >
            保存全部
          </button>
          <button
            type="button"
            class="play-ghost-button"
            data-action="cancel-all"
            @click="fixture.edit.cancelAll()"
          >
            取消全部
          </button>
          <button
            v-if="fixture.canAdd"
            type="button"
            class="play-ghost-button"
            data-action="add"
            @click="fixture.edit.add()"
          >
            新增一行
          </button>
        </div>
        <div :style="fixture.width ? { width: `${fixture.width}px` } : undefined">
          <!-- Element Plus 的 small 表格配小号控件，行高才容得下。 -->
          <ElConfigProvider :size="size === 'small' ? 'small' : 'default'">
            <VTable
              :columns="fixture.tableColumns"
              :data-source="fixture.edit.records.value"
              :pagination="false"
              :scroll="fixture.scroll"
              :size="size"
              row-key="id"
              bordered
            >
              <template #bodyCell="cell">
                <VTableEditCell
                  v-if="
                    fixture.edit.getCell(cell) ||
                    (fixture.trigger === 'click' && fixture.edit.canEditCell(cell))
                  "
                  :edit="fixture.edit"
                  :cell="cell"
                  :layout="layout"
                  :error-placement="errorPlacement"
                />
              </template>
            </VTable>
          </ElConfigProvider>
        </div>
      </section>

      <section class="play-case" data-case="shell">
        <header class="play-case__header">
          <h2>手写控件 + VTableEditShell</h2>
        </header>
        <p class="play-case__desc">
          useTableEdit 流程里手写的原生输入框，套上 VTableEditShell 后和 useTableEditable
          一样不改变列宽和行高。姓名清空后保存会出现校验错误。
        </p>
        <div class="play-toolbar">
          <button
            type="button"
            class="play-ghost-button"
            data-action="start-all"
            @click="shellSource.forEach((row) => shellEdit.start(row))"
          >
            编辑全部
          </button>
          <button
            type="button"
            class="play-ghost-button"
            data-action="save-all"
            @click="shellEdit.editableKeys.value.forEach((key) => void shellEdit.save(key))"
          >
            保存全部
          </button>
          <button
            type="button"
            class="play-ghost-button"
            data-action="cancel-all"
            @click="shellEdit.cancelAll()"
          >
            取消全部
          </button>
        </div>
        <VTable
          :columns="shellColumns"
          :data-source="shellEdit.records.value"
          :pagination="false"
          :size="size"
          row-key="id"
          bordered
        >
          <template #bodyCell="cell">
            <VTableEditShell
              v-if="shellEdit.isEditing(cell.record.id)"
              :cell="cell"
              :original="shellEdit.getOriginal(cell.record.id)"
              :layout="layout"
              :error="shellEdit.errors.value.get(cell.record.id)?.fields?.[shellField(cell.column)]"
              :error-placement="errorPlacement"
            >
              <input
                class="play-shell-input"
                :value="cell.record[shellField(cell.column)]"
                @input="
                  shellEdit.setDraft(cell.record.id, {
                    [shellField(cell.column)]: ($event.target as HTMLInputElement).value,
                  })
                "
              />
            </VTableEditShell>
          </template>
        </VTable>
      </section>
    </div>
  </VTableGuildConfigProvider>
</template>

<style scoped>
.play-shell-input {
  box-sizing: border-box;
  height: 32px;
  padding: 0 8px;
  border: 1px solid #d9d9d9;
  border-radius: 6px;
  font: inherit;
}
</style>
