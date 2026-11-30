# 从 ant-design-vue 迁移

这一页的目标不是宣称“完全兼容”，而是帮助你快速判断哪些表格页面可以低成本迁移，哪些地方需要明确调整。

## 适合迁移的场景

如果你的页面主要依赖这些能力，迁移成本通常比较可控：

- columns 列配置
- sorter 排序
- filters 筛选
- rowSelection 行选择
- expandable 展开行
- scroll 固定表头与横向滚动
- customRender、自定义行和常见插槽

## 主要收益

- 保留熟悉的列定义方式和常见交互模型。
- 把虚拟滚动收敛到同一张表格里，并继续沿用熟悉的列宽控制写法。
- 用 striped、hoverable、ui 等一等能力替代业务层样式补丁。
- 把主题切换和局部覆写收敛到统一模型中。

## 你需要注意的差异

### 1. 不是所有 API 都完全一致

vtable-guild 的设计方向是兼容高频表格使用方式，而不是逐项复制 ant-design-vue Table 的全部接口。

最重要的已知差异是：

- 内置分页默认关闭，传 `pagination` 配置对象启用，详见[分页](/guide/pagination)。
- `change` 事件签名为 `(filters, sorter, extra)`，启用分页后从 `extra.pagination` 读取分页状态；新增 `extra.action === 'paginate'`。
- resizeColumn 事件参数顺序为 (column, width)，而 ant-design-vue 文档里的顺序是 (width, column)。

用公开事件类型声明迁移后的处理函数，参数会按顺序获得类型推断：

```ts
import type { VTableEventProps } from '@vtable-guild/vtable-guild'

interface UserRow {
  key: string
  name: string
}

const handleChange: NonNullable<VTableEventProps<UserRow>['onChange']> = (
  _filters,
  _sorter,
  extra,
) => {
  if (extra.action === 'paginate' && extra.pagination) {
    console.log(extra.pagination.current, extra.pagination.pageSize)
  }
}

const handleResizeColumn: NonNullable<VTableEventProps<UserRow>['onResizeColumn']> = (
  column,
  width,
) => {
  column.width = width
}
```

如果只关心分页，使用 `pagination.onChange(page: number, pageSize: number): void`，完整示例见 [分页](/guide/pagination)。

下列以前需要调整、现在已与 ant-design-vue 完全对齐，可直接迁移：

- `column.fixed: true` 等同 `'left'`
- `loading` 接受 `boolean` 或 `{ spinning?, indicator?, tip? }` 对象
- `column.ellipsis` 接受 `boolean` 或 `{ showTitle?: boolean }`
- `size` 三档命名为 `small` / `middle` / `large`

### 2. 不要假设 antdv 的 props 都存在

只实现了 [API Reference](/guide/api-reference) 列出的 props。下面这些 ant-design-vue Table 上存在的字段当前没有实现，传了也不生效：

- `expandIconColumnIndex`：指定展开图标放在第几列。当前树形展开图标固定渲染在第一个数据列
- `sticky.offsetScroll` / `sticky.getContainer`：类型里声明了但没有接线，传了不生效；同一个 `sticky` 对象里的 `offsetHeader` / `offsetSummary` 是有效的

判断某个 API 能不能用，以 API Reference 和[完整 Agent API 参考](https://github.com/parade0393/vtable-guild/blob/release/2.x/docs/AGENT_API.md)为准，不要按 antdv 的经验补写。

## 常见映射

| ant-design-vue                                          | vtable-guild                                                        |
| ------------------------------------------------------- | ------------------------------------------------------------------- |
| bordered                                                | bordered                                                            |
| rowSelection                                            | rowSelection                                                        |
| expandable                                              | expandable                                                          |
| scroll.x / scroll.y                                     | scroll.x / scroll.y                                                 |
| sorter / sortOrder / defaultSortOrder                   | sorter / sortOrder / defaultSortOrder                               |
| filters / onFilter                                      | filters / onFilter                                                  |
| pagination / change(pagination, filters, sorter, extra) | 传分页对象启用；change 保留三参数，分页状态从 extra.pagination 读取 |
| rowClassName 实现斑马纹                                 | 优先改用 striped                                                    |
| 自行关闭 hover 效果                                     | 优先改用 hoverable                                                  |
| resizable / minWidth / maxWidth                         | 继续使用同名字段；resizeColumn 事件参数顺序为 (column, width)       |

## 保留旧的覆盖 CSS（兼容类名）

如果页面里已经写了一批 `.ant-table-thead > tr > th { ... }`、`:deep(.ant-table-cell)` 这样的覆盖样式，
逐条重写成 Tailwind 或 `ui` prop 的成本很高。可以开启兼容类名，让 vtable-guild 在原有元素上
额外输出一套 `ant-table-*` 类，旧选择器继续命中：

```ts
app.use(
  createVTableGuild({
    compatClass: true, // 默认关闭
  }),
)
```

这是全局开关，只在安装时读取一次，不支持运行时切换。开启后不改变 DOM 结构，也不引入任何样式，
只是在既有元素上多加 class，所以视觉表现与关闭时完全一致。

覆盖范围包括结构类（`ant-table-wrapper`、`ant-table-thead`、`ant-table-cell` 等）、
变体类（`ant-table-small`、`ant-table-bordered`）以及状态类
（`ant-table-row-selected`、`ant-table-cell-fix-left-last`、`ant-table-row-level-{n}` 等）。

启用分页时也会输出 `ant-table-pagination`、对应的对齐类以及 `ant-pagination-*` 结构和状态类。
表头启用省略时输出 `ant-table-cell-ellipsis`，虚拟表体也保留 `ant-table-body`。

### 与 ant-design-vue 共存时会串味吗

一般不会。ant-design-vue 4.x 默认通过 cssinjs 给每条规则的选择器注入 hash 类，实际产出形如：

```css
.ant-table-wrapper.css-dev-only-do-not-override-xxxxx .ant-table-thead > tr > th { ... }
```

我们的元素不带那个 hash 类，所以 **antdv 自己的样式匹配不到我们的表格**，而你手写的
`.ant-table-thead > tr > th` 能正常命中 —— 这正是需要的效果。

我们在同时加载 antdv 的页面上实测过：页面共有 178 条 `ant-table` 规则，命中我们表格元素的是 0 条。

::: warning 例外
如果你的项目使用了 `<StyleProvider :hashed="false">`，antdv 不再生成 hash 类，选择器退化为
`[class^='ant-table']`、`.ant-table-wrapper .ant-table-cell` 这类形式，此时 antdv 的样式会真的
作用到我们的表格上 —— 同一个页面上实测有 20 条规则会命中。这种情况下不要开启兼容类名。
:::

### 稳定性边界与写法建议

`compatClass` 开关本身是稳定 API。类名清单也保持向后兼容，删改会在 changelog 中明示。

不做承诺的是**类名之间的 DOM 结构关系**。我们会为性能继续调整 DOM —— 例如 2.5.0 删掉了虚拟滚动
的 per-row `<colgroup>`，宽表 DOM 节点数因此少了 40%。这类调整不会让类名消失，但会让依赖父子
关系的选择器失配。所以写覆盖 CSS 时，两种写法的抗变更能力差别很大：

```css
/* 推荐：只依赖类名存在于元素上，DOM 怎么调整都命中 */
.ant-table-cell {
  padding: 4px 8px;
}

/* 脆：依赖 thead > tr > th 的层级关系，DOM 一调整就失配 */
.ant-table-thead > tr > th {
  padding: 4px 8px;
}
```

上面「保留旧的覆盖 CSS」一节举的 `.ant-table-thead > tr > th` 正是脆的那一类 —— 它能立刻跑起来，
但如果你有机会顺手改写，优先降成单类选择器。

::: tip
兼容类名是迁移期的过渡辅助。长期仍建议迁移到 `ui` prop 或主题覆盖，那才是我们承诺稳定的定制入口。
:::

## 推荐迁移顺序

1. 先迁移一张依赖排序、筛选、选择的常规业务表格。
2. 再把页面里的视觉补丁替换为 bordered、striped、hoverable 和 ui 覆盖。
3. 最后再启用 virtual、resizable 这类增强能力。

这种顺序更稳，因为你可以先验证交互兼容性，再逐步引入新的表格能力。

## 一个简单的迁移思路

### 原页面里通常已经有这些内容

- dataSource
- columns
- rowKey
- onChange
- 若干样式补丁和 rowClassName

### 迁移时优先做这几件事

1. 保留原有数据结构和 columns 定义。
2. 把表格组件替换为 VTable。
3. 检查 change 回调是否依赖 pagination 参数，如果依赖，改为从 extra.pagination 读取。
4. 把样式补丁中与条纹行、hover 行、边框相关的部分改成对应 props。
5. 如果页面监听过 resizeColumn，一并确认事件参数顺序是否需要调整。
6. 确认是否需要 virtual 或 resizable，再逐步开启。

## 什么时候需要更谨慎

以下情况建议先做小范围验证：

- 页面高度依赖 ant-design-vue Table 的分页行为。
- 你有很多深度定制的表头、筛选下拉或复杂联动逻辑。
- 页面已经围绕旧表格写了大量 CSS 选择器（可先开启[兼容类名](#保留旧的覆盖-css-兼容类名)过渡）。

这类页面不是不能迁移，而是更适合先通过 [API Reference](/guide/api-reference) 和功能页确认具体边界。

## Type Declarations

迁移涉及的完整事件、分页、列和插件声明。声明引用的类型以及其他 props 见 [类型参考](/guide/type-reference)。

::: details Type Declarations

<<< @/.vitepress/type-declarations/table.ts#VTableEventProps

<<< @/.vitepress/type-declarations/table.ts#TableChangeExtra

<<< @/.vitepress/type-declarations/table.ts#TableFiltersInfo

<<< @/.vitepress/type-declarations/table.ts#VTableSorterResult

<<< @/.vitepress/type-declarations/table.ts#TablePaginationConfig

<<< @/.vitepress/type-declarations/table.ts#TablePaginationState

<<< @/.vitepress/type-declarations/table.ts#ColumnType

<<< @/.vitepress/type-declarations/table.ts#TableSticky

<<< @/.vitepress/type-declarations/config.ts#createVTableGuild

<<< @/.vitepress/type-declarations/config.ts#VTableGuildOptions

:::
