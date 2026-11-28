import type { ReferenceApiTable } from './types'

/** Composable entry points and API tables shared by the guides and reference page. */
export const composableApiTables = {
  'composable-index': {
    headers: ['函数', '用途', '完整 API'],
    rows: [
      ['`useTableQuery`', '查询草稿、参数转换、提交与重置。', '[查询提交](/guide/query#api)'],
      ['`useTableEdit`', '行草稿、校验、保存、取消和受控明细。', '[编辑](/guide/editing#api)'],
      [
        '`useTableEditable`',
        '将列编辑器接入行草稿与宿主控件。',
        '[列级编辑](/guide/editable-columns#api)',
      ],
      [
        '`useTableRequest`',
        '远程请求、分页、加载状态和刷新。',
        '[请求管理](/guide/remote-data#api)',
      ],
      [
        '`useTableDictionary`',
        '共享字典的选项、搜索和加载状态。',
        '[远程字典](/guide/dictionary#api)',
      ],
      [
        '`useColumnState`',
        '列显隐、固定和顺序偏好的恢复与保存。',
        '[列状态](/guide/column-display#column-state-api)',
      ],
      ['`useColumns`', '解析叶子列与多级表头元数据。', '[底层列解析](#use-columns-api)'],
      [
        '`useRowDragSort`',
        '组合原生行拖拽事件和受控重排结果。',
        '[底层行拖拽](#use-row-drag-sort-api)',
      ],
      ['`useTheme`', '为自定义组件组合主题与实例 slot class。', '[底层主题](#use-theme-api)'],
    ],
  },
  'editable-return': {
    headers: ['方法', '类型', '说明'],
    rows: [
      ['`trigger`', "`'manual' \\| 'click'`", '当前编辑触发模式。'],
      ['`layout`', "`'stable' \\| 'flow'`", '解析后的编辑布局方式。'],
      ['`errorPlacement`', "`'inline' \\| 'tooltip'`", '解析后的字段错误展示位置。'],
      [
        '`activeCells`',
        '`ComputedRef<ReadonlyMap<Key, TableEditableActiveCell>>`',
        '单元格触发模式下各行当前激活的单元格映射。',
      ],
      [
        '`canEditCell`',
        "`(context: Pick<CustomRenderContext<TRecord>, 'record' \\| 'column'>) => boolean`",
        '判断单元格在未编辑态是否可点击进入编辑（检查 editor、editable、readonly 与 disabled）。',
      ],
      [
        '`startCell`',
        '`(record: TRecord, column: ColumnType<TRecord>) => Promise<boolean>`',
        '激活指定单元格编辑，先提交冲突的活动单元格。',
      ],
      [
        '`commitCell`',
        '`(key: Key, column?: ColumnType<TRecord>) => Promise<boolean>`',
        '提交活动单元格；整行草稿无变更时直接退出且不调用 onSave。',
      ],
      [
        '`cancelCell`',
        '`(key: Key, column?: ColumnType<TRecord>) => Promise<boolean>`',
        '取消活动单元格，保留借用草稿或缓存新增行。',
      ],
      [
        '`ui`',
        '`Partial<Record<TableEditCellUiSlots, string>> \\| undefined`',
        '透传给编辑单元格与触发器的 slot class 覆盖。',
      ],
      [
        '`getCell`',
        "`(context: Pick<CustomRenderContext<TRecord>, 'record' \\| 'column'>) => TableEditableCellContext<TRecord> \\| undefined`",
        '读取编辑控件上下文。没有草稿、没有 editor/dataIndex、editable=false 或 readonly=true 时返回 undefined，保留只读展示。',
      ],
      [
        '`renderEditor`',
        '`(context: CustomRenderContext<TRecord>, ui?: Partial<Record<TableEditCellUiSlots, string>>, options?: TableEditRenderOptions<TRecord>) => VNodeChild`',
        '渲染注册的宿主编辑器。第三个参数可按单元格覆盖 `layout`、`errorPlacement`，并用 `sizer` 自定义占位层内容。在 TSX 的 `bodyCell` 中传入 `{ ...cell, value: cell.text, renderIndex: cell.index }`。没有编辑上下文时返回 `undefined`，表格继续使用只读展示。',
      ],
    ],
  },
  'editable-cell-context': {
    headers: ['字段', '类型', '说明'],
    rows: [
      ['`key`', '`Key`', '当前编辑行的稳定行键。'],
      ['`column`', '`TableColumnType<TRecord>`', '当前列定义。'],
      ['`draft`', '`TRecord`', '隔离的行草稿副本；修改通过 onChange 或 setDraft 提交。'],
      ['`valueType`', '`TableControlValueType`', '从列 editor、枚举或展示类型派生的控件键。'],
      ['`value`', '`unknown`', '当前字段的草稿值。'],
      [
        '`onChange`',
        '`(value: unknown) => void`',
        '更新当前字段并执行 editor.onValueChange；禁用时忽略更新。',
      ],
      ['`onSearch`', '`((keyword: string) => void) \\| undefined`', '接入字典时用于远程搜索。'],
      ['`fieldProps`', '`Record<string, unknown>`', '解析后的宿主控件属性。'],
      [
        '`options`',
        '`readonly TableDictionaryOption[]`',
        '显式选项、字典候选项或枚举派生选项，并补齐已知的已选标签。',
      ],
      ['`disabled`', '`boolean`', '列禁用条件或该行正在保存、取消时为 true。'],
      [
        '`readonly`',
        '`boolean`',
        '共享控件协议字段；getCell 返回的编辑上下文为 false，只读字段使用展示回退。',
      ],
      ['`loading`', '`boolean`', '字典加载状态；未接字典时为 false。'],
      [
        '`error`',
        '`string \\| undefined`',
        '当前字段的校验错误，或在单元格模式下回退显示行级错误。',
      ],
      ['`id`', '`string \\| undefined`', '共享控件协议的可选 ID；当前列编辑接线不填充。'],
      ['`name`', '`string \\| undefined`', '字段路径；数组 dataIndex 转为点分路径。'],
      ['`mode`', "`'query' \\| 'edit'`", '共享控件协议字段；列编辑为 edit。'],
      [
        '`lightFilter`',
        '`{ grouped: boolean; getPopupContainer: () => HTMLElement } \\| undefined`',
        '共享控件协议的筛选弹层上下文；当前列编辑接线不填充。',
      ],
      [
        '`cellEdit`',
        '`TableControlCellEditBridge \\| undefined`',
        '单元格触发编辑模式下的提交、取消与弹层状态桥接。',
      ],
      [
        '`autoFocusToken`',
        '`number \\| undefined`',
        '本次点击激活的一次性聚焦令牌，避免虚拟滚动或整行编辑抢焦点。',
      ],
      [
        '`consumeAutoFocus`',
        '`((token: number) => boolean) \\| undefined`',
        '消费一次性聚焦令牌，仅首次调用返回 true。',
      ],
    ],
  },
  'edit-cell-props': {
    headers: ['Prop', '类型', '默认值', '说明'],
    rows: [
      [
        '`edit`',
        "`Pick<UseTableEditableReturn<TRecord>, 'renderEditor'> & Partial<Pick<UseTableEditableReturn<TRecord>, 'trigger' \\| 'layout' \\| 'errorPlacement' \\| 'getCell' \\| 'canEditCell' \\| 'startCell' \\| 'ui'>>`",
        '必填',
        '传入 useTableEditable 返回值，或提供同一 renderEditor 协议的对象。',
      ],
      [
        '`cell`',
        '`TableBodyCellSlotProps<TRecord>`',
        '必填',
        'VTable bodyCell 的完整插槽上下文。组件将 text/index 转为编辑渲染器的 value/renderIndex。',
      ],
      ['`emptyText`', '`string`', '-', '单元格点击编辑只读触发态为空时的兜底文案。'],
      ['`editIcon`', '`boolean`', '`true`', '是否在悬停或聚焦触发器时显示编辑图标。'],
      [
        '`layout`',
        "`'stable' \\| 'flow'`",
        '-',
        '覆盖 useTableEditable 的 `layout`，只作用于当前单元格。',
      ],
      [
        '`errorPlacement`',
        "`'inline' \\| 'tooltip'`",
        '-',
        '覆盖 useTableEditable 的 `errorPlacement`，只作用于当前单元格。',
      ],
      [
        '`ui`',
        '`Partial<Record<TableEditCellUiSlots, string>>`',
        '-',
        '覆盖当前单元格的编辑或触发器 slot class。',
      ],
    ],
  },
  'edit-shell-props': {
    headers: ['Prop', '类型', '默认值', '说明'],
    rows: [
      ['`cell`', '`TableBodyCellSlotProps<TRecord>`', '必填', 'VTable bodyCell 的完整插槽上下文。'],
      [
        '`original`',
        '`TRecord`',
        '`cell.record`',
        '编辑前的记录，例如 `edit.getOriginal(key)`。占位层按它渲染，草稿变化不会改变单元格尺寸。',
      ],
      [
        '`layout`',
        "`'stable' \\| 'flow'`",
        "`'stable'`",
        '编辑单元格的布局方式，含义同 useTableEditable 的 `layout`。',
      ],
      [
        '`fill`',
        '`boolean`',
        '`false`',
        '让控件撑满单元格的高度，用于多行文本框这类多行控件。仅在 `stable` 布局下生效。',
      ],
      ['`error`', '`string`', '-', '当前字段的错误文案。'],
      [
        '`errorPlacement`',
        "`'inline' \\| 'tooltip'`",
        "`'inline'`",
        '错误的展示位置，含义同 useTableEditable 的 `errorPlacement`。',
      ],
      [
        '`ui`',
        '`Partial<Record<TableEditCellUiSlots, string>>`',
        '-',
        '覆盖当前单元格的编辑 slot class。',
      ],
    ],
  },
  'column-state-parameters': {
    headers: ['参数', '类型', '说明'],
    rows: [
      [
        '`source`',
        '`MaybeRefOrGetter<TableColumnsType<TRecord>>`',
        '必填的源列定义，支持数组、ref 或 getter。',
      ],
      ['`options`', '`UseColumnStateOptions`', '可选的默认偏好与存储配置，见下表。'],
    ],
  },
  'column-state-options': {
    headers: ['选项', '类型', '默认值', '说明'],
    rows: [
      [
        '`defaultValue`',
        '`TableColumnState`',
        '`{}`',
        '默认偏好与 reset 基线；用户保存的偏好通过 setState 或 restore 载入。',
      ],
      ['`storageKey`', '`string`', '-', '设置后自动读写偏好；省略时不读写存储。'],
      [
        '`storageType`',
        "`'localStorage' \\| 'sessionStorage'`",
        "`'localStorage'`",
        '浏览器存储类型；传入 storage 时使用自定义适配器。',
      ],
      ['`version`', '`string \\| number`', '`1`', '保存版本；恢复时仅接受严格相等的版本。'],
      [
        '`storage`',
        "`Pick<Storage, 'getItem' \\| 'setItem' \\| 'removeItem'>`",
        '-',
        '可选同步存储适配器；异步服务端偏好使用 setState 和 state。',
      ],
      ['`onError`', '`(error: unknown) => void`', '-', '存储访问或 JSON 解析失败时调用。'],
    ],
  },
  'column-state-return': {
    headers: ['属性或方法', '类型', '说明'],
    rows: [
      [
        '`columns`',
        '`WritableComputedRef<TableColumnsType<TRecord>>`',
        '源定义叠加偏好后的可写列配置；赋值只记录偏好。',
      ],
      [
        '`state`',
        '`ComputedRef<TableColumnState>`',
        '当前生效的可序列化偏好，供保存或监听；更新使用 setState。',
      ],
      [
        '`setState`',
        '`(value: TableColumnState) => void`',
        '替换偏好，忽略非法字段，并继续遵守列锁定规则。',
      ],
      ['`reset`', '`() => void`', '恢复首次记录的列显隐、固定、顺序和 defaultValue，并保存。'],
      [
        '`restore`',
        '`() => void`',
        '存储项缺失、读取或解析失败、版本不匹配时保留当前偏好。版本匹配时，将存储中的列偏好叠加到 `defaultValue`；若 `state` 缺失或为 `null`，则只应用默认偏好。',
      ],
      [
        '`save`',
        '`() => void`',
        '按 storageKey 保存当前 state 与 version；偏好变化时也会自动调用。',
      ],
    ],
  },
  'column-state-value': {
    headers: ['字段', '类型', '说明'],
    rows: [
      ['`visible`', '`boolean \\| undefined`', '列或列组是否显示。'],
      [
        '`fixed`',
        "`'left' \\| 'right' \\| false \\| undefined`",
        '顶层列或列组的固定区域；false 表示不固定。',
      ],
      ['`order`', '`number \\| undefined`', '顶层列或列组在固定区域内的顺序，接受非负安全整数。'],
    ],
  },
  'columns-parameters': {
    headers: ['参数', '类型', '说明'],
    rows: [
      [
        '`columns`',
        '`() => TableColumnsType<TRecord>`',
        '响应式列配置 getter，支持列组；选择列和展开列占位常量不进入解析结果。',
      ],
    ],
  },
  'columns-return': {
    headers: ['属性', '类型', '说明'],
    rows: [
      ['`leafColumns`', '`ComputedRef<TableColumnType<TRecord>[]>`', '递归展开列组后的叶子列。'],
      [
        '`headerRows`',
        '`ComputedRef<HeaderCellMeta<TRecord>[][]>`',
        '按深度排列的多级表头；HeaderCellMeta 是下表描述的推断结构，无需单独导入。',
      ],
    ],
  },
  'columns-header-meta': {
    headers: ['字段', '类型', '说明'],
    rows: [
      [
        '`column`',
        '`TableColumnType<TRecord> \\| TableColumnGroupType<TRecord>`',
        '当前表头的列或列组。',
      ],
      ['`colSpan`', '`number`', '表头占用的网格列数。'],
      ['`rowSpan`', '`number`', '表头跨越的行数。'],
      ['`colStart`', '`number`', '起始网格列号，从零开始。'],
      ['`colEnd`', '`number`', '结束网格列号。'],
      ['`depth`', '`number`', '表头层级，从零开始。'],
      ['`isLeaf`', '`boolean`', '当前表头没有子列时为 true。'],
      ['`leafColumns`', '`TableColumnType<TRecord>[]`', '当前表头关联的叶子列。'],
      [
        '`leafIndex`',
        '`number`',
        '叶子列在 useColumns 返回的全部 leafColumns 中的索引；列组为 -1，与网格列号不同。',
      ],
    ],
  },
  'row-drag-options': {
    headers: ['选项', '类型', '默认值', '说明'],
    rows: [
      ['`enabled`', '`() => boolean`', '必填', '动态判断是否启用拖拽。'],
      [
        '`getRowKey`',
        '`(record: TRecord, index: number) => Key`',
        '必填',
        '为行解析稳定行键，索引仅作为解析器上下文。',
      ],
      ['`dataSource`', '`() => TRecord[]`', '必填', '返回当前受控数据源。'],
      [
        '`childrenColumnName`',
        '`() => string \\| undefined`',
        "`'children'`",
        '返回树数据的子节点字段名。',
      ],
      [
        '`onDrop`',
        '`(newData: TRecord[], info: RowDragSortInfo) => void`',
        '-',
        '有效拖放产生顺序变化时调用；由业务写回 newData。',
      ],
    ],
  },
  'row-drag-return': {
    headers: ['属性或方法', '类型', '说明'],
    rows: [
      ['`draggingKey`', '`Ref<Key \\| null>`', '正在拖拽的行键；未拖拽时为 null。'],
      [
        '`dropTarget`',
        '`Ref<RowDragDropTarget \\| null>`',
        '放置目标，包含 key 和 before/after 位置。',
      ],
      ['`isDragging`', '`ComputedRef<boolean>`', '是否正在拖拽。'],
      [
        '`getBindings`',
        '`(record: TRecord, index: number, userProps?: Record<string, unknown>) => RowDragBindings`',
        '为 tr 生成拖拽属性；同名用户事件在内部处理之后调用。userProps.draggable=false 可让该行退出拖拽。',
      ],
    ],
  },
  'row-drag-bindings': {
    headers: ['字段', '类型', '说明'],
    rows: [
      ['`draggable`', '`boolean`', '原生 draggable 属性。'],
      ['`onDragstart`', '`(event: DragEvent) => void`', '开始拖拽并更新 draggingKey。'],
      ['`onDragover`', '`(event: DragEvent) => void`', '更新放置目标。'],
      ['`onDragleave`', '`(event: DragEvent) => void`', '离开目标时清理目标状态。'],
      ['`onDrop`', '`(event: DragEvent) => void`', '计算重排结果并调用配置中的 onDrop。'],
      ['`onDragend`', '`(event: DragEvent) => void`', '清理拖拽状态。'],
    ],
  },
  'theme-parameters': {
    headers: ['参数', '类型', '说明'],
    rows: [
      ['`componentName`', '`string`', '全局 theme 映射中的组件名称。'],
      ['`defaultTheme`', '`MaybeRef<T>`', '默认主题对象或 ref；T extends ThemeConfig。'],
      ['`props`', '`Record<string, unknown>`', '响应式组件 props；读取 variant、ui 和 class。'],
      ['`options`', '`UseThemeOptions \\| undefined`', '可选的兼容类名配置。'],
    ],
  },
  'theme-options': {
    headers: ['选项', '类型', '说明'],
    rows: [
      [
        '`compatClasses`',
        '`CompatClassConfig \\| undefined`',
        '兼容类名的 slots / variants 映射，仅在全局 compatClass 开启时使用。',
      ],
    ],
  },
  'theme-return': {
    headers: ['属性', '类型', '说明'],
    rows: [
      [
        '`slots`',
        "`Record<keyof T['slots'] & string, () => string>`",
        '普通对象；每个稳定函数懒读取当前默认主题、全局覆盖和实例 ui。调用 slots.root() 等获取 class，root 还合并 props.class。',
      ],
    ],
  },
} as const satisfies Record<string, ReferenceApiTable>
