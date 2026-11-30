# 从 2.x 升级到 3.x

使用同一个 npm 包。升级现有项目时，先安装 3.x，再检查下文列出的行为变化。

```bash
pnpm add @vtable-guild/vtable-guild@3
```

继续使用 2.x 的项目可以将依赖限定在 `@2`，并查阅 [2.x 文档](https://parade0393.github.io/vtable-guild/v2/)。

```bash
pnpm add @vtable-guild/vtable-guild@2
```

## 从稳定版 2.x 升级

- **自定义筛选重置。** 无参 `clearFilters()` 现在会提交重置值并请求关闭面板。如果你的按钮只重置草稿并等待用户确认，改用 `clearFilters({ confirm: false, closeDropdown: false })`。如果设了 `filterResetToDefaultFilteredValue: true`，重置值取自 `defaultFilteredValue`。[表头筛选](/guide/filtering)
- **筛选面板的外部点击。** 弹层在捕获阶段判断外部点击，外部控件的 `@mousedown.stop` 无法再让面板保持展开。把关联控件移到面板内，或通过 `filterDropdownOpen` 和 `onFilterDropdownOpenChange` 控制面板状态。[表头筛选](/guide/filtering)
- **已选行顺序。** `rowSelection.onChange` 返回的 `selectedRows` 按同次 `selectedRowKeys` 的顺序排列，并跳过没有可用记录的键。若批量操作依赖表格中的顺序，请在业务侧按所需顺序排列；若需要匹配键与记录，请按行键匹配。[行选择](/guide/selection)
- **布尔值显示。** 默认单元格现在把布尔值显示为 `true` 或 `false`。需要留空或显示业务文案的列可用 `customRender` 指定内容。[单元格显示](/guide/cell-display)
- **筛选配置类型。** `ColumnType` 的 `filters` 和 `onFilter` 现在也接受布尔值。读取列配置的工具函数可用 `Array.isArray(column.filters)` 判断显式选项列表，用 `typeof column.onFilter === 'function'` 判断能否直接调用筛选函数。[表头筛选](/guide/filtering)

## 从 2.9.0 alpha 升级

如果项目已用早期 alpha 的 `VTableQuery`，请检查查询配置：

- 将 `layout="form"` 改为 `layout-type="QueryFilter"`，也可以省略模式配置。现在的 `layout` 用于配置表单方向。需要标签式弹层筛选时使用 `layout-type="LightFilter"`。
- 将列上的 `query` 改为 `search`。默认 `preserve: true` 会在请求参数中保留隐藏和折叠的字段。需要省略它们时，在组件上设置 `:preserve="false"`。
- 改用 `defaultCollapsed` 或受控的 `collapsed` 管理折叠状态，通过 `collapseRender` 控制展开按钮。LightFilter 的提交时机由控件和弹层的确认交互决定。

完整配置和示例见 [Schema 查询](/guide/schema-query)。
