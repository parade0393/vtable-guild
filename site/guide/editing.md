# 编辑

减少逐列控件绑定代码可使用 [列级编辑与控件](/guide/editable-columns)；主表单一次提交全部明细、虚拟离屏校验与受控新增见 [外部表单与明细](/guide/detail-form)。本页聚焦 `useTableEdit` 的行草稿、校验与保存协议。

`useTableEdit` 按稳定行键管理行草稿、校验和异步保存。它不生成字段控件；页面可通过 `bodyCell` 接入现有 UI 控件。

本页包含行编辑示例和 [useTableEdit 完整 API](#api)。

## 编辑状态与校验协议

`useTableEdit` 对齐 [EditableProTable 的编辑协议](https://procomponents.ant.design/components/editable-table/)：`editableKeys` 表示当前编辑行，保存完成后退出编辑，校验或保存失败保留草稿；`onCancel` 完成后丢弃草稿。`add()` 对应缓存新增行，取消后该行消失。新增按钮和操作列由业务组合。

本例使用 `useTableEdit` 的公开方法连接输入和操作按钮。`edit.isEditing(key)` 接收稳定行键，判断该行是否仍有编辑草稿；保存或取消等待期间，以及校验、保存或取消失败后保留草稿时，仍返回 `true`。

<Demo src="editing/protocol">

<<< @/demos/editing/protocol.vue

</Demo>

```ts
const edit = useTableEdit<Member>({
  rowKey: 'key',
  mode: 'multiple',
  validate: (draft) => (draft.name.trim() ? undefined : { fields: { name: '请输入姓名' } }),
  onSave: async (draft, { key, original, isNew, signal }) => {
    const saved = await api.saveMember(draft, { signal })
    // 使用 key 定位已有记录，isNew 时插入；original 是进入编辑时的快照。
    updateDataSource(saved, { key, isNew, original })
    return saved // 也可返回 true / void 接受草稿，返回 false 保持编辑。
  },
})
```

`validate / toValue / onSave / onCancel` 的 `context` 包含 `key / original / isNew / signal`；`toDraft` 不含 `signal`。`cache` 新增的 `isNew` 为 `true`、`original` 为 `undefined`，可在保存结果中使用服务端新 key；`source` 新增立即写入源数据，按已有行编辑，不能改 key。

输入期间只调用 `setDraft()`，不要直接改写源数据或 `getDraft()` 的返回值。保存期间相同行的重复调用复用同一 Promise，不会重复调用 `onSave`。取消或更新草稿会中止旧任务，过期的成功或失败不能关闭新草稿；组件作用域销毁会清理全部任务。异步业务回调仍须传递并检查 `signal`，防止已经取消的请求写回业务数据。

编辑状态位于组合式函数中，虚拟行离屏卸载不会丢失草稿。分页、刷新、数据替换也不会自动取消草稿；业务需要在离开页面、切换数据集或删除记录时明确调用 `cancel / cancelAll`。

## 能力边界

`useTableEdit` 已提供行级状态、校验和保存协议，以下能力仍由业务组合：

- 自动查询或编辑表单生成、字段间依赖联动。
- 整表事务提交、撤销历史或具体 HTTP 服务。
- Excel 式方向键、Tab 连续编辑和单元格选区。

需要字段联动时可组合项目现有的表单方案；需要完整电子表格式编辑引擎时，可考虑 vxe-table。

## 虚拟滚动

虚拟行离屏时编辑器会卸载，但 `useTableEdit` 的草稿仍按稳定行键保留；行重新挂载后可继续编辑。切换数据集或删除记录时，业务需调用 `cancel / cancelAll`。

## API

以下汇总 `useTableEdit<TRecord>` 的全部配置、状态和方法。`TRecord` 是业务行类型；受控明细与一次提交的完整使用场景见[明细表单](/guide/detail-form)。

### useTableEdit 选项

#### 行草稿与保存

异步校验、保存与取消使用的 `context` 为 `{ key, original, isNew, signal }`；`toDraft` 使用不含 `signal` 的 `TableEditDraftContext<TRecord>`。

<!-- @api: reference editing-options -->

#### 受控源与新增

`dataSource` 与 `onChange` 连接父级源记录，`createRecord` 与 `maxRows` 配置新增行为。

<!-- @api: reference detail-form-options -->

### useTableEdit 返回值

#### 行状态与操作

<!-- @api: reference editing-state -->

#### 明细快照与全量校验

配置 `dataSource` 后，`records` 包含源记录和编辑草稿，可绑定到表格；配合 `onChange` 可在保存后回写。未传 `dataSource` 时只包含编辑会话和缓存新增行。主表单提交使用 `validateAll()` 返回的快照。

<!-- @api: reference detail-form-return -->

### TableEditAddConfig

`add(record, config)` 的第二个参数控制新增位置与缓存策略；省略 `record` 时由 `createRecord()` 提供记录。

<!-- @api: reference editing-add-config -->

### VTable Props

<!-- @api: props editing -->

## Type Declarations

`TRecord` 表示业务行类型。完整声明见[类型参考](/guide/type-reference)。

::: details 查看类型声明

<<< @/.vitepress/type-declarations/features.ts#RowEditingProtocol

<<< @/.vitepress/type-declarations/table.ts#Key

:::

## 相关页面

- [自定义行与插槽](/guide/api-wiring-and-slots)
- [虚拟滚动](/guide/virtualization)
- [API Reference](/guide/api-reference)
