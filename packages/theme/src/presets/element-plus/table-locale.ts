import type { VTableGuildTableLocale } from '@vtable-guild/core'

export const elementPlusTableLocale = {
  tree: { expand: '展开行', collapse: '收起行', retry: '加载失败，点击重试' },
  cell: {
    copy: '复制',
    copied: '已复制',
    copyFailed: '复制失败',
    edit: '编辑',
    clickToEdit: '点击编辑',
    cancelEdit: '取消编辑',
  },
  header: {
    sortTriggerAsc: '点击升序',
    sortTriggerDesc: '点击降序',
    cancelSort: '取消排序',
    filterTriggerAriaLabel: '筛选',
  },
  filterDropdown: {
    searchPlaceholder: '搜索筛选项',
    emptyText: '暂无匹配数据',
    resetText: '重置',
    // 与 element-plus 官方 zh-cn locale 对齐：el.table.confirmFilter = '筛选'
    confirmText: '筛选',
    selectAllText: '全选',
  },
  empty: {
    text: '暂无数据',
  },
  loading: {
    text: '加载中...',
  },
  selection: {
    selectAll: '全选所有',
    selectInvert: '反选当页',
    selectNone: '清空所有',
    selectionsTriggerAriaLabel: '选择操作',
  },
} as const satisfies VTableGuildTableLocale

export const elementPlusTableEnUSLocale = {
  tree: { expand: 'Expand row', collapse: 'Collapse row', retry: 'Loading failed, retry' },
  cell: {
    copy: 'Copy',
    copied: 'Copied',
    copyFailed: 'Copy failed',
    edit: 'Edit',
    clickToEdit: 'Click to edit',
    cancelEdit: 'Cancel editing',
  },
  header: {
    sortTriggerAsc: 'Sort ascending',
    sortTriggerDesc: 'Sort descending',
    cancelSort: 'Cancel sorting',
    filterTriggerAriaLabel: 'Filter',
  },
  filterDropdown: {
    searchPlaceholder: 'Search filters',
    emptyText: 'No matching data',
    resetText: 'Reset',
    confirmText: 'Filter',
    selectAllText: 'Select all items',
  },
  empty: {
    text: 'No Data',
  },
  loading: {
    text: 'Loading...',
  },
  selection: {
    selectAll: 'Select all data',
    selectInvert: 'Invert current page',
    selectNone: 'Clear all',
    selectionsTriggerAriaLabel: 'Selection options',
  },
} as const satisfies VTableGuildTableLocale
