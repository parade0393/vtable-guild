# @vtable-guild/vtable-guild

## 3.0.1

### Patch Changes

- [`24e3297`](https://github.com/parade0393/vtable-guild/commit/24e3297d8441d985a3b61218357d7c224c5052d1) Thanks [@parade0393](https://github.com/parade0393)! - Exclude test, spec, bench, typecheck, and declaration files when scanning sources for prebuilt Tailwind 3 CSS utilities so template placeholders and test-only classes are not emitted into published CSS.

## 3.0.0

### Major Changes

- [`ca52b8a`](https://github.com/parade0393/vtable-guild/commit/ca52b8a25d1399fd3b169e971d1440748233c0b7) Thanks [@parade0393](https://github.com/parade0393)! - Release VTable Guild 3.0 as the stable version of the features developed in the 2.9 alpha series. It brings schema queries and LightFilter, remote request orchestration, persisted column settings, lazy tree loading, and row and cell editing. Click-to-edit is opt-in and supports keyboard interaction, validation, and customizable editors in both presets.

  When upgrading from 2.8.1, review custom filters, selection callbacks, and boolean cell rendering. `clearFilters()` submits by default, `selectedRows` follows selected-key order, and default boolean cells render `true` or `false` as text. Projects upgrading from an early alpha should also review the query layout and `search` field configuration.

  See the [2.x to 3.x migration guide](https://parade0393.github.io/vtable-guild/en/guide/migration-v2-to-v3) for changes and upgrade examples.

### Minor Changes

- [#57](https://github.com/parade0393/vtable-guild/pull/57) [`c83d1ba`](https://github.com/parade0393/vtable-guild/commit/c83d1ba6a2821b91495a1a87aa59cf0697057d88) Thanks [@parade0393](https://github.com/parade0393)! - Add schema query and form components, inline row editing, dictionaries, batch controls, and request polling APIs.

- [`ae61d9b`](https://github.com/parade0393/vtable-guild/commit/ae61d9bae550fb1c0611252d8db9a93897676fb1) Thanks [@parade0393](https://github.com/parade0393)! - Make `light` the default schema query layout. Fields use compact, configurable control widths, and the actions follow the fields. Set `layout="form"` to keep the responsive grid. Queries that already pass `autoSubmit` and omit `layout` now submit on field changes. Automatic submission still requires `autoSubmit`.

  Export `TableBuiltinControlValueType` and `TableControlValueType` for built-in control suggestions and custom registry keys in schema queries and editable columns.

- [#53](https://github.com/parade0393/vtable-guild/pull/53) [`677051d`](https://github.com/parade0393/vtable-guild/commit/677051de58f84319fce252ebacc6c53a3acb665b) Thanks [@parade0393](https://github.com/parade0393)! - - 新增 `manual` 服务端模式与 `useTableRequest` 请求编排：显式跳过本地排序 / 筛选 / 分页，组合式函数提供竞态安全的加载、防抖、刷新与远程末页回退。
  - 新增 `VTableSelectionAlert` 批量操作提示条，外观对齐 React ProTable 现行样式，支持跨页 keys 计数、受控清空与自定义操作插槽。
  - 新增列展示能力：`copyable` 复制、表头 `tooltip` 说明、`valueEnum` 枚举映射（可联动生成筛选项与状态点）与表级 `columnEmptyText` 空值占位。
  - 列设置面板支持逐列锁定（`disable`）、`hideInSetting`、固定左右与顶层拖拽换序；新增 `useColumnState` 列偏好持久化。
  - 工具栏新增受控搜索框与 `filter` / `extra` 插槽，支持 `multipleLine` 多行布局。
  - antd 对齐：`expandIconColumnIndex`、`expandColumnTitle`、`loading.delay / wrapperClassName`、`showSorterTooltip` 配置对象与 `clearFilters` 受控提交语义。
  - 行为变化：布尔 `false` 单元格由空白改为渲染 `false`；列设置面板默认启用固定与拖拽入口（`options: { fixed: false, draggable: false }` 可关闭）；`clearFilters()` 无参调用默认立即提交。

- [#55](https://github.com/parade0393/vtable-guild/pull/55) [`e633ad6`](https://github.com/parade0393/vtable-guild/commit/e633ad62a17c7755d2231b997a8e140c65d70ba2) Thanks [@parade0393](https://github.com/parade0393)! - Add ProTable-style query submission, editable row drafts and validation, field renderer registries, lazy tree loading with retries, and public table scroll methods.

- [`eeeefa3`](https://github.com/parade0393/vtable-guild/commit/eeeefa32ffa21c86b9e95c772c21cfa2fde47703) Thanks [@parade0393](https://github.com/parade0393)! - Redesign the alpha schema query API around `layoutType="QueryFilter"` and `layoutType="LightFilter"`. QueryFilter is the default and uses the query container width, `span`, and field `colSize` to lay out and collapse a responsive search form. LightFilter uses filter chips with popups and groups `secondary` fields under More filters. Both modes use the existing `useTableQuery` state and control factories for Ant Design Vue and Element Plus.

  Replace `layout="form"` with `layoutType="QueryFilter"` or omit the mode prop. `layout` now sets the form direction. `layoutType="LightFilter"` applies popup filters on selection or confirmation. Rename column `query` to `search` and use `preserve` to control whether hidden and collapsed fields are included in request parameters. The new collapse options replace `collapsedCount` and `collapsible`. Popup interaction now determines submission timing for LightFilter, replacing `autoSubmit` and `debounceTime`.

  LightFilter evaluates dependent field visibility against pending popup edits and submits newly revealed fields together on confirmation. Time, date-time and date-time-range controls wait for footer confirmation so intermediate selections do not submit early. Ant Design Vue tags mode stays open after each selection, like multiple mode.

- [`67cffb8`](https://github.com/parade0393/vtable-guild/commit/67cffb88f354ed8c25ab0ea32f36256a1141cc08) Thanks [@parade0393](https://github.com/parade0393)! - Improve column settings with full-row drag reordering, before/after insertion indicators, and configurable drag-state theme slots and spacing for both presets.

  Add keyboard navigation, focus management, menu semantics, and localized labels to bulk selection controls. Localize detail-row expand buttons and preserve selection announcements when using a custom selection alert info slot.

- [#67](https://github.com/parade0393/vtable-guild/pull/67) [`27db37e`](https://github.com/parade0393/vtable-guild/commit/27db37e3fe19dbd85610850d10e3d27160fecbbb) Thanks [@parade0393](https://github.com/parade0393)! - - 工具栏全屏只需 `options.fullScreen`：`VTableToolbar` 位于 `VTable` 的 `title` / `footer` 插槽内时默认以表格根元素为全屏目标，`fullscreenTarget` 仍可指定其他元素并优先生效。表格根元素全屏时自带背景与滚动。
  - 浏览器全屏时，筛选菜单、选择菜单、页大小菜单、列设置面板与 Tooltip 默认挂载到全屏元素内，不再被全屏层遮住；显式的 `getPopupContainer` 不受影响。
  - Tooltip 在首选方向空间不足、对侧放得下时自动翻转。
  - 工具栏搜索草稿改为可选受控：不绑定 `v-model:search-value` 时由组件持有草稿，`search` 事件始终带上提交的关键词。
  - 行为变化：点击搜索清空图标在 `clearSearch` 之后额外触发 `search('')`。同时在两个事件里发起请求的业务，保留 `search` 中的处理即可。

### Patch Changes

- [#64](https://github.com/parade0393/vtable-guild/pull/64) [`00099a1`](https://github.com/parade0393/vtable-guild/commit/00099a1f7adef72abba1ee7adc11aa47761109ee) Thanks [@parade0393](https://github.com/parade0393)! - Center Antdv header titles against the full cell width while keeping sorting and filtering controls at their original right edge. Balance the measured control width so custom filter icons and truncated titles remain aligned without overlapping controls.

- [#60](https://github.com/parade0393/vtable-guild/pull/60) [`7db2b41`](https://github.com/parade0393/vtable-guild/commit/7db2b416ee971c1c07409b4f539e41c9ccc4365f) Thanks [@parade0393](https://github.com/parade0393)! - Fix dynamic table slots and callbacks so empty, body, header and filter content update without remounting the table. Keep custom filter dismissal working when its slot changes, and apply replacement cell transformers and popup containers immediately.

  Export the seven column settings, toolbar and progress icons from the aggregate package root. Internal workspace packages remain private and are not published separately.

- [#62](https://github.com/parade0393/vtable-guild/pull/62) [`eebf8d4`](https://github.com/parade0393/vtable-guild/commit/eebf8d4fbcca664bdf40ddd4292a37e5195293a5) Thanks [@parade0393](https://github.com/parade0393)! - Fix Element Plus header alignment for plain, sortable, and filterable columns. Center Antdv titles against the complete cell width for columns with `align: 'center'`, keeping sorting and filtering controls at their original right edge and usable when long headers are truncated.

  Preserve body-cell center and right alignment when ellipsis tooltips are enabled in either preset.

- [`e974fb3`](https://github.com/parade0393/vtable-guild/commit/e974fb3313d9a570ff85d293f6e8dda7f16f887b) Thanks [@parade0393](https://github.com/parade0393)! - Unify filter, selection, column settings, density, and page-size popups with shared positioning, transitions, and preset tokens.

  Preserve visible overflow in custom popup containers and keep Escape local to the active popup while restoring trigger focus. Support keyboard activation of filter triggers.

## 2.9.0-alpha.9

### Minor Changes

- [`eeeefa3`](https://github.com/parade0393/vtable-guild/commit/eeeefa32ffa21c86b9e95c772c21cfa2fde47703) Thanks [@parade0393](https://github.com/parade0393)! - Redesign the alpha schema query API around `layoutType="QueryFilter"` and `layoutType="LightFilter"`. QueryFilter is the default and uses the query container width, `span`, and field `colSize` to lay out and collapse a responsive search form. LightFilter uses filter chips with popups and groups `secondary` fields under More filters. Both modes use the existing `useTableQuery` state and control factories for Ant Design Vue and Element Plus.

  Replace `layout="form"` with `layoutType="QueryFilter"` or omit the mode prop. `layout` now sets the form direction. `layoutType="LightFilter"` applies popup filters on selection or confirmation. Rename column `query` to `search` and use `preserve` to control whether hidden and collapsed fields are included in request parameters. The new collapse options replace `collapsedCount` and `collapsible`. Popup interaction now determines submission timing for LightFilter, replacing `autoSubmit` and `debounceTime`.

  LightFilter evaluates dependent field visibility against pending popup edits and submits newly revealed fields together on confirmation. Time, date-time and date-time-range controls wait for footer confirmation so intermediate selections do not submit early. Ant Design Vue tags mode stays open after each selection, like multiple mode.

## 2.9.0-alpha.8

### Minor Changes

- [`ae61d9b`](https://github.com/parade0393/vtable-guild/commit/ae61d9bae550fb1c0611252d8db9a93897676fb1) Thanks [@parade0393](https://github.com/parade0393)! - Make `light` the default schema query layout. Fields use compact, configurable control widths, and the actions follow the fields. Set `layout="form"` to keep the responsive grid. Queries that already pass `autoSubmit` and omit `layout` now submit on field changes. Automatic submission still requires `autoSubmit`.

  Export `TableBuiltinControlValueType` and `TableControlValueType` for built-in control suggestions and custom registry keys in schema queries and editable columns.

## 2.9.0-alpha.7

### Minor Changes

- [#67](https://github.com/parade0393/vtable-guild/pull/67) [`27db37e`](https://github.com/parade0393/vtable-guild/commit/27db37e3fe19dbd85610850d10e3d27160fecbbb) Thanks [@parade0393](https://github.com/parade0393)! - - 工具栏全屏只需 `options.fullScreen`：`VTableToolbar` 位于 `VTable` 的 `title` / `footer` 插槽内时默认以表格根元素为全屏目标，`fullscreenTarget` 仍可指定其他元素并优先生效。表格根元素全屏时自带背景与滚动。
  - 浏览器全屏时，筛选菜单、选择菜单、页大小菜单、列设置面板与 Tooltip 默认挂载到全屏元素内，不再被全屏层遮住；显式的 `getPopupContainer` 不受影响。
  - Tooltip 在首选方向空间不足、对侧放得下时自动翻转。
  - 工具栏搜索草稿改为可选受控：不绑定 `v-model:search-value` 时由组件持有草稿，`search` 事件始终带上提交的关键词。
  - 行为变化：点击搜索清空图标在 `clearSearch` 之后额外触发 `search('')`。同时在两个事件里发起请求的业务，保留 `search` 中的处理即可。

## 2.9.0-alpha.6

### Minor Changes

- [`67cffb8`](https://github.com/parade0393/vtable-guild/commit/67cffb88f354ed8c25ab0ea32f36256a1141cc08) Thanks [@parade0393](https://github.com/parade0393)! - Improve column settings with full-row drag reordering, before/after insertion indicators, and configurable drag-state theme slots and spacing for both presets.

  Add keyboard navigation, focus management, menu semantics, and localized labels to bulk selection controls. Localize detail-row expand buttons and preserve selection announcements when using a custom selection alert info slot.

## 2.9.0-alpha.5

### Patch Changes

- [`e974fb3`](https://github.com/parade0393/vtable-guild/commit/e974fb3313d9a570ff85d293f6e8dda7f16f887b) Thanks [@parade0393](https://github.com/parade0393)! - Unify filter, selection, column settings, density, and page-size popups with shared positioning, transitions, and preset tokens.

  Preserve visible overflow in custom popup containers and keep Escape local to the active popup while restoring trigger focus. Support keyboard activation of filter triggers.

## 2.9.0-alpha.4

### Patch Changes

- [#64](https://github.com/parade0393/vtable-guild/pull/64) [`00099a1`](https://github.com/parade0393/vtable-guild/commit/00099a1f7adef72abba1ee7adc11aa47761109ee) Thanks [@parade0393](https://github.com/parade0393)! - Center Antdv header titles against the full cell width while keeping sorting and filtering controls at their original right edge. Balance the measured control width so custom filter icons and truncated titles remain aligned without overlapping controls.

- [#62](https://github.com/parade0393/vtable-guild/pull/62) [`eebf8d4`](https://github.com/parade0393/vtable-guild/commit/eebf8d4fbcca664bdf40ddd4292a37e5195293a5) Thanks [@parade0393](https://github.com/parade0393)! - Fix Element Plus header alignment for plain, sortable, and filterable columns. Center Antdv titles against the complete cell width for columns with `align: 'center'`, keeping sorting and filtering controls at their original right edge and usable when long headers are truncated.

  Preserve body-cell center and right alignment when ellipsis tooltips are enabled in either preset.

## 2.9.0-alpha.3

### Patch Changes

- [#60](https://github.com/parade0393/vtable-guild/pull/60) [`7db2b41`](https://github.com/parade0393/vtable-guild/commit/7db2b416ee971c1c07409b4f539e41c9ccc4365f) Thanks [@parade0393](https://github.com/parade0393)! - Fix dynamic table slots and callbacks so empty, body, header and filter content update without remounting the table. Keep custom filter dismissal working when its slot changes, and apply replacement cell transformers and popup containers immediately.

  Export the seven column settings, toolbar and progress icons from the aggregate package root. Internal workspace packages remain private and are not published separately.

## 2.9.0-alpha.2

### Minor Changes

- [#57](https://github.com/parade0393/vtable-guild/pull/57) [`c83d1ba`](https://github.com/parade0393/vtable-guild/commit/c83d1ba6a2821b91495a1a87aa59cf0697057d88) Thanks [@parade0393](https://github.com/parade0393)! - Add schema query and form components, inline row editing, dictionaries, batch controls, and request polling APIs.

## 2.9.0-alpha.1

### Minor Changes

- [#55](https://github.com/parade0393/vtable-guild/pull/55) [`e633ad6`](https://github.com/parade0393/vtable-guild/commit/e633ad62a17c7755d2231b997a8e140c65d70ba2) Thanks [@parade0393](https://github.com/parade0393)! - Add ProTable-style query submission, editable row drafts and validation, field renderer registries, lazy tree loading with retries, and public table scroll methods.

## 2.9.0-alpha.0

### Minor Changes

- [#53](https://github.com/parade0393/vtable-guild/pull/53) [`677051d`](https://github.com/parade0393/vtable-guild/commit/677051de58f84319fce252ebacc6c53a3acb665b) Thanks [@parade0393](https://github.com/parade0393)! - - 新增 `manual` 服务端模式与 `useTableRequest` 请求编排：显式跳过本地排序 / 筛选 / 分页，组合式函数提供竞态安全的加载、防抖、刷新与远程末页回退。
  - 新增 `VTableSelectionAlert` 批量操作提示条，外观对齐 React ProTable 现行样式，支持跨页 keys 计数、受控清空与自定义操作插槽。
  - 新增列展示能力：`copyable` 复制、表头 `tooltip` 说明、`valueEnum` 枚举映射（可联动生成筛选项与状态点）与表级 `columnEmptyText` 空值占位。
  - 列设置面板支持逐列锁定（`disable`）、`hideInSetting`、固定左右与顶层拖拽换序；新增 `useColumnState` 列偏好持久化。
  - 工具栏新增受控搜索框与 `filter` / `extra` 插槽，支持 `multipleLine` 多行布局。
  - antd 对齐：`expandIconColumnIndex`、`expandColumnTitle`、`loading.delay / wrapperClassName`、`showSorterTooltip` 配置对象与 `clearFilters` 受控提交语义。
  - 行为变化：布尔 `false` 单元格由空白改为渲染 `false`；列设置面板默认启用固定与拖拽入口（`options: { fixed: false, draggable: false }` 可关闭）；`clearFilters()` 无参调用默认立即提交。

## 2.8.1

### Patch Changes

- [#51](https://github.com/parade0393/vtable-guild/pull/51) [`36f64e8`](https://github.com/parade0393/vtable-guild/commit/36f64e8a745a5ab1a14999b247003c4c88bb1657) Thanks [@parade0393](https://github.com/parade0393)! - - 修复无分页树形表格的表头全选状态，将折叠后代纳入统计，与全选操作保持一致。
  - 修复 `VTableSummary` 的发布类型声明，保留 props 和 `Row` / `Cell` 子组件类型，并在构建后校验消费方类型声明。
  - 修复重新生成 CSS 时样式入口短暂缺失的问题，避免运行中的 Playground 热更新失败。

## 2.8.0

### Minor Changes

- [`8d79260`](https://github.com/parade0393/vtable-guild/commit/8d792606454c736a468c7ae0094073b61b19a07c) Thanks [@parade0393](https://github.com/parade0393)! - 新增 opt-in 分页 `pagination`，叶子列 `minWidth` 同时成为布局下限。

  **分页 `pagination`（默认关闭）**

  `:pagination="{}"` 开启，不传或传 `false` 时行为不变。按「筛选 → 排序 → 按根记录分页 → 展开树」切分数据，
  子节点不占名额；`total` 缺省时取筛选排序后的根记录数，远程场景传当前页数据与完整 `total`。配置参考
  ant-design-vue 4.2.6，两套预设均可用。
  - **事件**：`change(filters, sorter, extra)` 三参数签名不变，开启后所有 action 附带 `extra.pagination`，
    `extra.action` 新增 `'paginate'`（穷尽检查需补此分支）
  - **`layout` + `#paginationItem`**：`layout` 用有序数组或 `{ left, right }` 排列 `total` / `sizes` /
    `prev` / `pager` / `next` / `jumper`，`{ slot: '名称' }` 处渲染业务内容
  - **主题**：`paginationTheme` / `elementPlusPaginationTheme` + `--vtg-pagination-*` tokens 与中英文语言包
  - 其余配置（受控 `current` / `pageSize`、`pagerCount`、`simple`、`showSizeChanger`、`showQuickJumper`、
    `itemRender` 等）见[分页](/guide/pagination)；开启后排序 / 筛选 / 分页默认滚回表体顶部，可用
    `scroll.scrollToFirstRowOnChange: false` 关闭；表头全选限定当前页，跨页选择用
    `preserveSelectedRowKeys: true`

  **`minWidth` 成为布局下限（行为变更）**

  显式 `minWidth` 现在同时约束布局与拖拽，fixed / auto 布局、固定表头、固定列与虚拟表共用同一组宽度；
  下限之和超过容器时产生横向滚动。已有 `minWidth` 配置可能使列更宽或更早横向溢出，`width` / `maxWidth`
  小于 `minWidth` 时不再覆盖下限。未配置或非法值不新增布局约束，拖拽仍保留 50px 兜底。

  **修复**
  - 选择列下拉菜单点击触发器不再被立即关闭
  - 分页页大小弹层遵循裁剪祖先的纵向边界
  - 补全 `compatClass` 在虚拟滚动表体与分页上的输出，新增 `antdvPaginationCompatClasses`

## 2.7.1

### Patch Changes

- [`723938a`](https://github.com/parade0393/vtable-guild/commit/723938aba158b4d135a85e8bf4f352fed2dac543) Thanks [@parade0393](https://github.com/parade0393)! - 修复未开启 `virtualColumn` 时，虚拟表滚到最右再连续拖窄列导致表头与表体错位的问题（[#38](https://github.com/parade0393/vtable-guild/issues/38) 后续）

## 2.7.0

### Minor Changes

- [`d401f31`](https://github.com/parade0393/vtable-guild/commit/d401f31fd61e45d1d8ebb998f77571b1f076cad8) Thanks [@parade0393](https://github.com/parade0393)! - VTable 新增列显示、列顺序与行拖拽排序三项能力：
  - **`ColumnType.visible`**：受控控制列是否显示，隐藏只作用于显示层，列上的排序/筛选状态不会丢失；分组列整组隐藏，子列全部隐藏时空组自动移除
  - **`TableProps.columnOrder`**：按列 key 数组重排顶层列，未匹配的列保持原相对顺序，选择列/展开列固定行首
  - **`TableProps.rowDraggable` + `rowDragEnd` 事件**：原生 HTML5 整行拖拽，拖放结束返回重排后的 dataSource 与 `{ draggedKey, targetKey, orderedKeys }`
    - 受控模式，虚拟滚动下可用
    - `orderedKeys` 在树形数据下按数据顺序递归含子节点
    - `customRow` 返回 `draggable: false` 的行退出拖拽
    - 树形数据采用跨父移动语义：拖到目标行前/后即插入目标行的同级位置，节点自带子树，带环防护
  - **新增 UI slots 与 CSS tokens**：`trDragging` / `trDropAbove` / `trDropBelow` slots，`--vtg-table-row-drop-indicator-color` token（两套预设同步）

## 2.6.4

### Patch Changes

- [`d390508`](https://github.com/parade0393/vtable-guild/commit/d39050809dbd51465cdd0d14adbf0c614ba7dcfa) Thanks [@parade0393](https://github.com/parade0393)! - - 新增 `scroll.y: 'auto'`：表格自动适应父容器高度，组件内部扣减表头与固定 summary，虚拟 / 普通模式均支持
  - 修复拖拽列宽后虚拟列不同步、表头与表体错位的问题 ([#40](https://github.com/parade0393/vtable-guild/issues/40))
  - 修复虚拟模式下行分隔线丢失的问题 ([#39](https://github.com/parade0393/vtable-guild/issues/39))

## 2.6.3

### Patch Changes

- [#36](https://github.com/parade0393/vtable-guild/pull/36) [`f43b246`](https://github.com/parade0393/vtable-guild/commit/f43b246e8a950be2698bfdcea88e235613ce839f) Thanks [@parade0393](https://github.com/parade0393)! - fix(table): prebuilt 模式列对齐失效、子组件预设掉样式与固定列表格宽度异常

  三处 `cssMode: 'prebuilt'` 管道缺陷，以及一处与 ant-design-vue 的布局行为偏差：
  - **列 `align` 在 prebuilt 下失效**：`align` 生成的 `text-center` 等工具类没有经过 `vtg-` 前缀
    管道，而预构建 CSS 只有 `.vtg-text-*` 规则，表头更被基类 `vtg-text-left` 明确压成左对齐。现在
    表体、表头与汇总单元格的 align 类统一经 `tableContext.vtgClass` 输出；`tailwind3` / `tailwind4`
    模式行为不变。
  - **注入核心子组件的预设主题未加前缀**：Table 通过 context 向 Button / Checkbox / Input / Radio /
    Scrollbar / Tooltip 注入的预设主题（如 element-plus）是裸类名，而 `useTheme` 只对内置默认主题做
    前缀处理——element-plus + prebuilt 下这些子组件的预设结构类全部落空，视觉退化为 antdv；antdv
    下也会产生一份冗余的裸类副本。现在仅在 Table 的 provide 侧对预设调用 `prefixThemeConfig`，用户
    经 ConfigProvider 传入的自定义主题保持原样不前缀。
  - **有固定列且未设 `scroll.x` 时表格宽度异常**：表格被内联 `width: max-content`（ant-design-vue
    不会这样做），导致表格不撑满容器、固定列不贴容器边缘、未声明宽度的列按内容撑开，双表模式下
    表头表与表体表宽度口径不一致而错位。现在未声明 `scroll.x` 时恒定 `width: 100%`；
    `scroll={{ x: 'max-content' }}` 的显式 opt-in 不受影响。

## 2.6.2

### Patch Changes

- [#34](https://github.com/parade0393/vtable-guild/pull/34) [`fee8d41`](https://github.com/parade0393/vtable-guild/commit/fee8d4141cea01b09f51d221d2c8c18b388a34d5) Thanks [@parade0393](https://github.com/parade0393)! - fix(table): 修复虚拟滚动滚不到最后一行

  `virtual` 开启后，滚到底时末尾若干行落在可滚动范围之外，看不见也滚不到。行实际高度越是超出估算值，
  丢掉的行越多——站点 10 万行示例上缺口达 80 万 px。三个独立缺陷叠加所致：
  - **行高测量整个失效**：`useChildren` 把 `renderFunc` 已经返回的 `VNode[]` 又包了一层数组，Vue 的
    `normalizeSlotValue` 会把内层数组归一成 Fragment，`Item` 于是把测量 `ref` 挂到了 Fragment 上，
    而 Vue 给 Fragment 的 ref 值是它的起始文本锚点、不是元素节点。`useHeights` 拿到 Text 直接跳过，
    **没有任何一行被测量过**，可视区计算永远走估算分支，`scrollHeight` 恒等于 `行数 × itemHeight`。
  - **`offsetHeight` 取整丢小数**：每行的小数部分在可视窗口内累加（实测 9 行约 1.9px），表现为滚到底
    时最后一行被裁掉一截。改用 `getBoundingClientRect().height`；祖先存在 transform 缩放时仍回退
    `offsetHeight`，避免测量值脱离 `scroll.y` 所在的布局像素坐标系。同时把「量到 0」视作「没量到」，
    防止未布局完或折叠中的瞬时状态把位置表压小。
  - **默认行高估算值不匹配主题**：`useVirtual` 兜底用 `'middle'`（47px），而主题
    `defaultVariants.size` 是 `'large'`（55px），且 `size` prop 默认为 `undefined`——即**所有未显式
    传 `size` 的表格**都在按错误行高估算。

  不定行高（含换行文本、动态内容）下的滚动范围现在会随实测收敛；定高快路径（`rowHeight`）不受影响。

## 2.6.1

### Patch Changes

- [`5fe098a`](https://github.com/parade0393/vtable-guild/commit/5fe098aa26557770992f459866e0ea2e617a67b0) Thanks [@parade0393](https://github.com/parade0393)! - fix(table): 补全 ant-design-vue 表格兼容类名，覆盖排序筛选状态、固定表头与列、选择列、展开树形、空态、概要栏及列宽拖拽结构。

## 2.6.0

### Minor Changes

- [`5be8063`](https://github.com/parade0393/vtable-guild/commit/5be806338a837b2f4bb1640bb155d6703191ae9a) Thanks [@parade0393](https://github.com/parade0393)! - compat: 新增 antdv 兼容类名开关 `compatClass`，迁移时不必重写旧的覆盖 CSS

  **新增 API**
  - `createVTableGuild({ compatClass: true })`：全局 opt-in、默认关闭。开启后在既有元素上额外输出一套
    `ant-table-*` 类名，antdv 时期写的 `.ant-table-thead > tr > th` 这类覆盖 CSS 继续命中，
    不必逐条改写成 `ui` prop 或 Tailwind。
    只在安装时读取一次，不支持运行时切换；不改动 DOM 结构、不引入任何样式，
    开与不开的渲染结果像素一致（playground 三页整页截图逐字节相同）。

  覆盖三类类名，均以 ant-design-vue 4.2.6 源码为准：
  - 结构类：`ant-table-wrapper`、`ant-table-thead`、`ant-table-cell`、`ant-table-placeholder` 等
  - 变体类：`ant-table-small`、`ant-table-middle`、`ant-table-bordered`
  - 状态类：`ant-table-row-selected`、`ant-table-row-level-{n}`、`ant-table-cell-fix-left-last`、
    `ant-table-ping-left` 等

  **与 antdv 共存**

  antdv 4.x 默认经 cssinjs 给每条规则注入 hash 类，我们的元素不带该 hash，所以 antdv 自身的样式匹配不到
  我们的表格（同页实测 178 条 `ant-table` 规则命中 0 条），而你手写的选择器照常生效。
  例外：项目使用 `<StyleProvider :hashed="false">` 时 antdv 选择器退化为 `[class^='ant-table']` 一类形式，
  实测有 20 条会命中我们的表格，这种情况下不要开启。

  **稳定性边界**：`compatClass` 开关本身是稳定 API，类名清单也保持向后兼容、删改走 changelog 明示；
  但类名之间的 DOM 结构关系不做承诺——后续为性能调整 DOM 时，`.ant-table-thead > tr > th` 这类依赖
  父子关系的选择器可能失配。建议尽量写 `.ant-table-cell { }` 这样的单类选择器，它只依赖类名存在于
  元素上，抗结构变更。兼容类名仍是迁移期的过渡辅助，长期建议迁移到 `ui` prop 或主题覆盖。
  详见[从 ant-design-vue 迁移](https://parade0393.github.io/vtable-guild/guide/migration-from-antd)。

  同时导出映射表 `antdvTableCompatClasses` 与 `CompatClassConfig` / `UseThemeOptions` 类型，
  自定义组件可经 `useTheme(name, theme, props, { compatClasses })` 接入同一套机制。

## 2.5.0

### Minor Changes

- [`c88f935`](https://github.com/parade0393/vtable-guild/commit/c88f935f03b3a5923eef4ca05dad09c7e8f90e3a) Thanks [@parade0393](https://github.com/parade0393)! - virtual: 横向虚拟化 `virtualColumn` + 虚拟滚动内核优化

  **新增 API**
  - `virtualColumn`：横向虚拟化，只渲染视口内的列。严格 opt-in、默认 `false`，仅在 `virtual` 下生效。
    实测 1 万行 × 200 列：可视列数 200 → 13，连续滚动 longtask 4,391ms → **0**，DOM 节点数 3,659 → 1,415。
    6 列基准档开与不开完全持平，所以列不多时不必开。
    列宽不要求声明数字（`auto`、百分比都支持），因为宽度是从表头实测的。
    已知边界：列滚出窗口时挂在该列表头上的筛选面板 / tooltip 会随之卸载；
    列上有 `customCell` / `customRender`、固定列未分列两端等情况下会被忽略并回落到渲染全部列（dev 期给出原因）。
  - `rowHeight`：定高快路径。传入时跳过 ResizeObserver 与行高实测，滚动期每帧成本减半。
    仅在每行实际高度确实等于该值时使用；有换行文本或自定义高度渲染时不要传。

  **性能**
  - 消除虚拟滚动路径上三处无条件 O(n)：非树数据不再触发全量树展平；滚动不再每帧重建全表前缀和；
    删除返回值未被使用的 `useDiffItem`。另修非虚拟路径 `TableBody` 缺守卫的 O(n²) `find()`。
    10 万行挂载不再随行数增长（1k 11ms → 10 万 13ms，DOM 节点数两档恒为 167）。
  - 行位置表改为 `PrefixSums`（`Float64Array` 持久化 + 增量更新 + 二分），滚动从 O(n) 降到 O(log n)，
    与 TanStack Virtual / el-table-v2 同一算法复杂度。
  - 虚拟行不再各自渲染 `<colgroup>`，6 列档 DOM 节点数 −33%、200 列档 −40%。

  **修复**
  - `auto` / 百分比列宽在虚拟模式下被当作 0 计入 `scrollWidth`，导致横向滚动范围不足、滚不到最后几列。
  - 拖拽列宽时 `table-layout: fixed` 下画面要到松手才跳变，现在实时跟随。

  **内部注意**：`ColGroup` 改为读 `columnWidths`（与 `TableCell` / `TableHeaderCell` 同源）；
  core 的 `PrefixHeights` 更名为 `PrefixSums` 并同时服务行高与列宽两条轴。

## 2.4.1

### Patch Changes

- [#26](https://github.com/parade0393/vtable-guild/pull/26) [`b6b6f85`](https://github.com/parade0393/vtable-guild/commit/b6b6f850c06dd88dcb29855d01f375a03cdd4074) Thanks [@parade0393](https://github.com/parade0393)! - 补全 npm 包元信息，让包在 npm 上能被搜到、点得进文档站：
  - `homepage` 从 GitHub README 锚点改为文档站 https://parade0393.github.io/vtable-guild/
  - `keywords` 补 `virtual-scroll`、`datatable`、`data-grid`、`vue-table`、`tailwind-variants`、
    `component-library`、`typescript`
  - `description` 写明虚拟滚动与 antdv / element-plus 预设切换

  仅元信息变更，不涉及任何运行时行为。

## 2.4.0

### Minor Changes

- [#24](https://github.com/parade0393/vtable-guild/pull/24) [`0b4eb49`](https://github.com/parade0393/vtable-guild/commit/0b4eb490efead22162ba1f2621fd925f1f60722a) Thanks [@parade0393](https://github.com/parade0393)! - 新增浏览器单文件产物 `dist/index.full.mjs`，通过 `@vtable-guild/vtable-guild/full` 导出。

  该产物只把 `vue` 保留为 external，`tailwind-variants` 及其依赖全部内联，可以直接被 import map 或
  `<script type="module">` 指向，无需打包器参与：

  ```html
  <script type="importmap">
    {
      "imports": {
        "@vtable-guild/vtable-guild": "https://cdn.jsdelivr.net/npm/@vtable-guild/vtable-guild/dist/index.full.mjs"
      }
    }
  </script>
  <link
    rel="stylesheet"
    href="https://cdn.jsdelivr.net/npm/@vtable-guild/vtable-guild/css/style.css"
  />
  ```

  主入口 `.` 仍是 `preserveModules` 产物，打包器场景不受影响，也不应改用 `./full`——那份产物无法 tree-shake。

## 2.3.0

### Minor Changes

- [#22](https://github.com/parade0393/vtable-guild/pull/22) [`62d44d8`](https://github.com/parade0393/vtable-guild/commit/62d44d8e80e5927d4790e3093e229f46465f13b8) Thanks [@parade0393](https://github.com/parade0393)! - perf & build: round-2 optimizations

  **构建产物**
  - 聚合包启用 `preserveModules`：产物从 302KB 单文件改为按源码模块保留（103 个模块），消费方打包器可做模块级 tree-shaking
  - `tailwind-variants` 改为 external + dependencies 声明，不再内联
  - 主入口不再产出不可达的 `index.cjs`（`exports` 从未暴露 require 条目）；`tailwind3-preset` 的 CJS 版本单独构建保留

  **运行时性能**
  - 横向滚动状态拆为独立布尔 computed，滚动不再触发全表固定列样式重算
  - `subThemeSlots` 改为稳定引用 + 懒求值函数，variant 变化只影响实际读取对应 slot 的组件
  - 树形选择：消除 O(n²) 的 findIndex 回查、半选后代集合记忆化（整表 O(n²) → 拓扑变化时 O(n)）
  - 树形数据新增 record→行元信息 Map，替换三处每行 O(n) 的 `.find()` 查找
  - 虚拟滚动 `scrollWidth` 提为 computed

  **开发体验**
  - 新增 `devWarn`（core 导出）：rowKey 缺失回退 index 时给出开发期警告
  - 新增 `createSvgIcon` 图标工厂（icons 导出）

  **内部注意**：`TableContext.subThemeSlots` 字段类型由 `string` 变为 `() => string`，直接消费该 context 的自定义代码需同步调整调用方式。

## 2.2.2

### Patch Changes

- [`47056f4`](https://github.com/parade0393/vtable-guild/commit/47056f48144b2ee8d6404966b64602cbd1100b00) Thanks [@parade0393](https://github.com/parade0393)! - Improve virtual scrolling performance, table state synchronization, and playground coverage for large-data scenarios.

## 2.2.1

### Patch Changes

- [`4e3f1d2`](https://github.com/parade0393/vtable-guild/commit/4e3f1d2900e23434a7a0f667075b85e187d9c393) Thanks [@parade0393](https://github.com/parade0393)! - Fix Tailwind 3 preset package output and consumption support.

## 2.2.0

### Minor Changes

- [#15](https://github.com/parade0393/vtable-guild/pull/15) [`9670141`](https://github.com/parade0393/vtable-guild/commit/96701417b34bebd255e83006e82fc2ba8f6fa748) Thanks [@parade0393](https://github.com/parade0393)! - Prefix internal prebuilt utility classes with `vtg-` by default, add configurable `classPrefix`, and add a Tailwind CSS 4 mode that keeps internal utilities unprefixed.

## 2.1.4

### Patch Changes

- [`4977c79`](https://github.com/parade0393/vtable-guild/commit/4977c791be18d3da33ed7f9e8a957fe009bcc8fc) Thanks [@parade0393](https://github.com/parade0393)! - Add `css/style` as the preferred prebuilt CSS entry and keep `css/tailwind3` as a compatibility alias.

## 2.1.3

### Patch Changes

- [`2acf06f`](https://github.com/parade0393/vtable-guild/commit/2acf06f749e1a1fb2fec652968fae9fcd5d8824a) Thanks [@parade0393](https://github.com/parade0393)! - Add type declarations for CSS subpath exports and document Ant Design Vue-aligned table column type aliases.

## 2.1.2

### Patch Changes

- [`dcac8da`](https://github.com/parade0393/vtable-guild/commit/dcac8daf01f26240a4fc5efd6ced8cf392995833) Thanks [@parade0393](https://github.com/parade0393)! - Fix Tailwind CSS 3 consumption by shipping a prebuilt `css/tailwind3` entry that includes the component theme CSS and generated utilities.

## 2.1.1

### Patch Changes

- [`b1be02b`](https://github.com/parade0393/vtable-guild/commit/b1be02bded36fe2686f92cecc07d08ef2bf79116) Thanks [@parade0393](https://github.com/parade0393)! - fix: align element-plus theme styles and add feature limitation docs
  - align element-plus filter dropdown styles with upstream
  - add min-w-0 to table root to constrain width in flex/grid parents
  - refine element-plus font stack and drop playground override
  - document tree table lazy loading and expand row preserve-expanded-content limitations

## 2.1.0

### Minor Changes

- [`e84a3a2`](https://github.com/parade0393/vtable-guild/commit/e84a3a268c85292605f74d20aa740c3f86d6ab6e) Thanks [@parade0393](https://github.com/parade0393)! - Align the table API more closely with ant-design-vue, including fixed columns,
  loading options, ellipsis behavior, and size naming.

  Add `EXPAND_COLUMN` and `SELECTION_COLUMN` sentinel support for controlling
  expand and selection column placement.

  Fix filter and sorter dropdown interactions, improve external CSS utility
  coverage, and update compatibility, installation, and type reference docs.

## 2.0.6

### Patch Changes

- [`fc0cc39`](https://github.com/parade0393/vtable-guild/commit/fc0cc39cba2f1beccfefb343c4c2e3a07104076b) Thanks [@parade0393](https://github.com/parade0393)! - fix(vtable-guild): restore type hints for createVTableGuild theme parameter

  Fixed missing type hints for the `theme` parameter in `createVTableGuild()` by adding module augmentation to the bundled type declarations. The `theme` object now correctly shows available keys (table, button, checkbox, radio, input, tooltip, scrollbar) with full IntelliSense support.

## 2.0.5

### Patch Changes

- [`b6b51d2`](https://github.com/parade0393/vtable-guild/commit/b6b51d2f005acd16a3e920b65649df06248f94a7) Thanks [@parade0393](https://github.com/parade0393)! - fix: ensure single-package CSS integration works in both workspace dev and published usage
  - keep @vtable-guild/vtable-guild/css as the canonical CSS entry and package-level published asset
  - align playground integration with documented usage by importing package CSS from the CSS entry file
  - fix aggregated CSS copy/rewrite flow so style resolution does not break after packaging
  - normalize table-related arbitrary utility color classes for reliable Tailwind generation

## 2.0.4

### Patch Changes

- [`af327e4`](https://github.com/parade0393/vtable-guild/commit/af327e4cb9ef44c09cc85e8f3dd3a2f240ee45a8) Thanks [@parade0393](https://github.com/parade0393)! - chore: 收敛为单包发布，刷新安装文档与类型校验
  - 将 core/icons/theme/table 源码内联到 `@vtable-guild/vtable-guild` 产物，发布包不再引用 workspace 依赖
  - 新增 `./css`、`./css/tokens`、`./css/presets/*` 导出，构建时通过 `scripts/copy-theme-css.mjs` 拷贝主题样式
  - 使用独立 `tsconfig.build.json` 做 `vue-tsc --noEmit`，避免污染其他包
  - 补充 `theme-overrides.typecheck.spec.ts` 固化主题覆写类型面
  - 文档：`package-consumption.md` 重命名为 `installation.md` 并同步安装指引

## 2.0.3

### Patch Changes

- [`4e7ff0e`](https://github.com/parade0393/vtable-guild/commit/4e7ff0ed7803c48cbf52c49717d00f5103f00307) Thanks [@parade0393](https://github.com/parade0393)! - fix: 修复外部项目的 theme 类型提示与模块增强导出
  - core: 收紧 `VTableGuildThemeOverrides`，改为通过 `VTableGuildThemeOverridesMap` 做类型扩展
  - theme: 将模块增强内联到入口声明，确保生成的 `dist/index.d.ts` 保留组件主题类型
  - vtable-guild: 同步发布聚合包，带出类型修复

- Updated dependencies [[`4e7ff0e`](https://github.com/parade0393/vtable-guild/commit/4e7ff0ed7803c48cbf52c49717d00f5103f00307)]:
  - @vtable-guild/core@2.0.3
  - @vtable-guild/theme@2.0.3
  - @vtable-guild/table@2.0.3

## 2.0.2

### Patch Changes

- [`6649ca7`](https://github.com/parade0393/vtable-guild/commit/6649ca7d762d443cc122f8348bddd723d96a825c) Thanks [@parade0393](https://github.com/parade0393)! - fix: 修复外部项目类型提示缺失，增强 theme 配置类型推导
  - core: 新增 VTableGuildThemeOverridesMap 接口支持 module augmentation
  - theme: 通过 augment.ts 注入所有组件的精确 ThemeConfig 类型
  - table: 修复生成的 .d.ts 中 import 路径为工作区相对路径的问题
  - docs: 新增 ui Slot 参考页，列出所有 60+ theme slot

- Updated dependencies [[`6649ca7`](https://github.com/parade0393/vtable-guild/commit/6649ca7d762d443cc122f8348bddd723d96a825c)]:
  - @vtable-guild/core@2.0.2
  - @vtable-guild/theme@2.0.2
  - @vtable-guild/table@2.0.2

## 2.0.1

### Patch Changes

- fix: 修复外部项目类型提示缺失，增强 theme 配置类型推导
  - core: 新增 VTableGuildThemeOverridesMap 可增强接口，createVTableGuild 的 theme 参数现在有完整的 key 和 slot 级别类型补全
  - theme: 通过 module augmentation 注入内置组件的精确 ThemeConfig 类型
  - table: 修复 .d.ts 中 import 路径为工作区相对路径的问题，新增 tsconfig.build.json
  - theme/table: dts 构建配置添加 paths 清空，防止 workspace paths 泄漏到声明文件
  - docs: 新增 ui Slot 参考页，列出全部 60+ theme slot 及使用示例

- Updated dependencies []:
  - @vtable-guild/core@2.0.1
  - @vtable-guild/theme@2.0.1
  - @vtable-guild/table@2.0.1

## 2.0.0

### Patch Changes

- Updated dependencies [[`f3f1eae`](https://github.com/parade0393/vtable-guild/commit/f3f1eaed310ab6c6d77b4bd9bc4d0149aba05d29)]:
  - @vtable-guild/theme@2.0.0
  - @vtable-guild/table@2.0.0

## 1.0.2

### Patch Changes

- 4e5951f: Fix preset CSS mounting so both built-in presets can apply from root without requiring users to manually add HTML attributes.

  Update the element-plus usage guidance to keep the default theme CSS import, append the element-plus preset CSS, and rely on createVTableGuild to sync the active preset automatically.

- Updated dependencies [4e5951f]
  - @vtable-guild/core@1.0.2
  - @vtable-guild/table@1.0.2
  - @vtable-guild/theme@1.0.2

## 1.0.1

### Patch Changes

- 59da816: fix: resolve vite-plugin-dts path alias issue causing broken `.d.ts` exports

  The generated `dist/index.d.ts` was resolving `@vtable-guild/*` package names to relative
  source paths (e.g. `../../core/src/index.ts`) due to `tsconfig.base.json` `paths` aliases
  being followed by vite-plugin-dts. Added `compilerOptions: { paths: {} }` override to
  preserve bare package identifiers in declaration output.

## 1.0.0

### Minor Changes

- c24a498: initial release of vtable-guild packages

### Patch Changes

- Updated dependencies [c24a498]
  - @vtable-guild/core@1.0.0
  - @vtable-guild/icons@1.0.0
  - @vtable-guild/table@1.0.0
  - @vtable-guild/theme@1.0.0
