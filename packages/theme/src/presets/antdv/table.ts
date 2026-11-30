// packages/theme/src/presets/antdv/table.ts

import type { ThemeConfig } from '@vtable-guild/core'

/**
 * Ant Design Vue Table 主题。
 *
 * 使用 --vtg-table-* CSS 变量实现视觉对齐。
 * 亮色/暗色通过 preset CSS（如 presets/antdv.css）中的 :root / .dark 切换。
 *
 * ⚠️ 注意 Tailwind CSS 4 消歧语法：
 * - 颜色使用 text arbitrary value + CSS variable
 * - 字号使用 text length arbitrary value + CSS variable
 * - 不要省略类型提示，Tailwind 无法推断意图
 */
/** 对齐类映射，由 cell 组件消费，同时确保类名进入 theme dist 被 Tailwind 扫描 */
export const TABLE_ALIGN_CLASSES = {
  left: 'text-left',
  center: 'text-center',
  right: 'text-right',
} as const

export const antdvTableTheme = {
  slots: {
    root: [
      'relative w-full min-w-0',
      'font-[family-name:var(--vtg-table-font-family)]',
      'text-[length:var(--vtg-table-font-size)]',
      'leading-[var(--vtg-table-line-height)]',
      // 浏览器全屏（VTableToolbar 的 options.fullScreen）：全屏元素默认透明并显示黑色
      // backdrop，内容超出视口时也不会滚动。
      '[&:fullscreen]:overflow-auto [&:fullscreen]:bg-[color:var(--vtg-table-bg)]',
    ].join(' '),
    wrapper: 'w-full overflow-auto',
    // ---- scroll.y: 'auto' 自动高度布局 ----
    // root 填满父容器：块级父靠 h-full，flex 父靠 flex-1（对非 flex 父无效，无副作用）；
    // title/footer 自然占位，wrapper 吃掉剩余高度供表体测量。box-border 防止
    // 无 Tailwind preflight 环境下边框/内边距把 h-full 撑出父容器。
    rootAutoHeight: 'box-border flex h-full min-h-0 flex-1 flex-col',
    // flex-col 必须：默认 row 会把表头/表体/summary 横排。overflow-hidden 覆盖
    // wrapper 的 overflow-auto——prebuilt CSS 中 .vtg-overflow-hidden 排在
    // .vtg-overflow-auto 之后（Tailwind 同组工具类的固定顺序），后者胜出成立。
    wrapperAutoHeight: 'flex min-h-0 flex-1 flex-col overflow-hidden',
    table: [
      'w-full border-separate border-spacing-0',
      'bg-[color:var(--vtg-table-bg)]',
      'text-[color:var(--vtg-table-text-color)]',
    ].join(' '),
    thead: '',
    tbody: '',
    widthConstraintCell: 'h-0 border-0 p-0 text-[0px] leading-none',
    widthConstraintInner: 'block h-0 overflow-hidden',
    widthLayoutCell: 'box-border',
    tr: 'group/row transition-colors',
    groupedHeaderTable: '',
    groupedHeaderTh: '',
    groupedHeaderTd: '',
    th: [
      'box-border relative text-left font-semibold',
      'bg-[color:var(--vtg-table-header-bg)]',
      'text-[color:var(--vtg-table-header-color)]',
      'border-b border-[color:var(--vtg-table-border-color)]',
      // 表头 cell 间分割线（::before 伪元素）
      'before:absolute before:end-0 before:top-1/2 before:-translate-y-1/2',
      'before:block before:w-px before:h-[1.6em]',
      'before:bg-[color:var(--vtg-table-header-split-color)]',
      'last:before:bg-transparent',
    ].join(' '),
    td: [
      'box-border group/cell align-middle',
      'bg-[color:var(--vtg-table-bg)]',
      'text-[color:var(--vtg-table-text-color)]',
      'border-b border-[color:var(--vtg-table-border-color)]',
    ].join(' '),
    empty: 'text-center text-[color:var(--color-text-disabled)]',
    loading: [
      'absolute inset-0 z-[4]',
      'flex items-center justify-center',
      'bg-[color:var(--vtg-table-loading-overlay-bg)]',
    ].join(' '),
    // A non-interactive left spacer balances the actual trailing controls. The
    // title stays centered in the full cell while the icons keep their right edge.
    headerCellInner:
      "flex min-w-0 items-center [&[data-align=center]]:before:content-[''] [&[data-align=center]]:before:shrink-0 [&[data-align=center]]:before:w-[var(--vtg-header-title-spacer,0px)]",
    // Tooltip's block trigger is flex; fill it so the inherited text-align applies.
    // 编辑壳的控件层会向上下外扩，省略包裹层在编辑态不能裁剪。
    bodyCellEllipsis:
      'block flex-1 min-w-0 overflow-hidden text-ellipsis whitespace-nowrap has-[[data-vtg-edit-layout=stable]]:overflow-visible',

    // ---- 排序相关 ----
    thSortable: 'cursor-pointer select-none hover:bg-[color:var(--vtg-table-header-sort-hover-bg)]',
    thSorted: 'bg-[color:var(--vtg-table-header-sort-bg)] before:!bg-transparent',
    tdSorted: 'bg-[color:var(--vtg-table-body-sort-bg)]',
    sortButton:
      'inline-flex shrink-0 flex-col items-center justify-center text-xs leading-none ml-1',
    sortIconDown: '-mt-[0.225em]',
    sortAreaOuter: 'flex flex-auto min-w-0',
    sortAreaWrapper: 'flex flex-auto items-center justify-between min-w-0',
    sortAreaTitle: 'flex-1 min-w-0',
    headerHelp:
      'inline-flex shrink-0 items-center ml-1 text-[color:var(--color-muted)] cursor-help',
    cellContent:
      'inline-flex max-w-full items-center gap-1 align-top [&>div]:min-w-0 has-[[data-vtg-edit-layout=stable]]:flex has-[[data-vtg-edit-layout=stable]]:w-full',
    copyButton:
      'inline-flex shrink-0 items-center justify-center border-0 bg-transparent p-1 text-[color:var(--color-primary)] cursor-pointer disabled:opacity-50',
    cellStatus:
      "inline-flex items-center gap-1 before:content-[''] before:size-1.5 before:rounded-full before:bg-[color:var(--color-muted)] [&[data-status=success]]:before:bg-[color:var(--vtg-cell-success)] [&[data-status=warning]]:before:bg-[color:var(--vtg-cell-warning)] [&[data-status=error]]:before:bg-[color:var(--vtg-cell-error)] [&[data-status=processing]]:before:bg-[color:var(--color-primary)]",
    cellTag:
      'inline-flex items-center whitespace-nowrap border border-[color:var(--vtg-cell-tag-border)] rounded-[var(--vtg-cell-tag-radius)] px-[var(--vtg-cell-tag-padding-inline)] text-[length:var(--vtg-cell-tag-font-size)] leading-[var(--vtg-cell-tag-line-height)] bg-[color:var(--vtg-cell-tag-bg)] text-[color:var(--color-muted)] [&[data-status=success]]:text-[color:var(--vtg-cell-success)] [&[data-status=warning]]:text-[color:var(--vtg-cell-warning)] [&[data-status=error]]:text-[color:var(--vtg-cell-error)] [&[data-status=processing]]:text-[color:var(--color-primary)]',

    cellProgress:
      'inline-flex w-full min-w-[var(--vtg-cell-progress-min-width)] max-w-[var(--vtg-cell-progress-max-width)] items-center gap-[var(--vtg-cell-progress-gap)] align-middle',
    // stable 布局：占位层撑满一行，控件层用 -100% 的行首外边距叠回它上面，
    // 单元格的固有宽度和行高都只由占位层决定。
    // 控件层的宽度等于展示内容的宽度；窄列里它不足 --vtg-editor-min-inline-size 时，
    // 控件（控件层的子元素）向单元格的左右内边距外扩。外扩发生在 contain: inline-size 之内，不影响列宽。
    // fill 的控件层改为绝对定位，直接铺到单元格上，四边各留出编辑器的间隙。留在流内靠拉伸取得高度时，
    // flex 会先按内容高度排一遍，多行文本在这一遍里溢出，浏览器就此留下滚动条，文字的折行随之和展示态不同。
    // 行内错误出现时控件层回到流内（错误文字要排在它下面），此时由子元素外扩。
    editCell:
      'min-w-0 data-[vtg-edit-layout=stable]:relative data-[vtg-edit-layout=stable]:flex data-[vtg-edit-layout=stable]:flex-1 data-[vtg-edit-layout=stable]:flex-wrap data-[vtg-edit-layout=stable]:items-center',
    editSizer:
      'basis-full shrink-0 min-w-0 invisible pointer-events-none data-[vtg-edit-strut=true]:basis-0',
    editControl: [
      'min-w-0 [&>*]:w-full [&[data-vtg-edit-error=tooltip]>span>*]:w-full',
      'data-[vtg-edit-layout=stable]:basis-full data-[vtg-edit-layout=stable]:shrink-0',
      'data-[vtg-edit-layout=stable]:[margin-inline-start:-100%]',
      'data-[vtg-edit-layout=stable]:[contain:inline-size]',
      '[&[data-vtg-edit-layout=stable]:not([data-vtg-edit-fill])]:[--vtg-edit-bleed-inline:clamp(0px,calc((var(--vtg-editor-min-inline-size)_-_100%)_/_2),max(0px,var(--vtg-table-cell-padding-inline)_-_var(--vtg-editor-inset-inline)))]',
      '[&[data-vtg-edit-fill=true]:not([data-vtg-edit-bleed])]:[--vtg-edit-bleed-inline:max(0px,var(--vtg-table-cell-padding-inline)_-_var(--vtg-editor-inset-inline))]',
      '[&[data-vtg-edit-layout=stable]>*]:mx-[calc(-1_*_var(--vtg-edit-bleed-inline,0px))]',
      '[&[data-vtg-edit-layout=stable]>*]:w-[calc(100%_+_2_*_var(--vtg-edit-bleed-inline,0px))]',
      '[&[data-vtg-edit-fill=true]:not([data-vtg-edit-bleed])>*]:!mx-[calc(-1_*_var(--vtg-edit-bleed-inline,0px))]',
      '[&[data-vtg-edit-fill=true]:not([data-vtg-edit-bleed])>*]:!w-[calc(100%_+_2_*_var(--vtg-edit-bleed-inline,0px))]',
      'data-[vtg-edit-bleed=true]:my-[calc(var(--vtg-editor-inset-block)_-_var(--vtg-table-cell-padding-block))]',
      'data-[vtg-edit-fill=true]:self-stretch',
      '[&[data-vtg-edit-fill=true]_textarea]:!max-w-none',
      '[&[data-vtg-edit-fill=true][data-vtg-edit-bleed=true]]:absolute',
      '[&[data-vtg-edit-fill=true][data-vtg-edit-bleed=true]]:!m-0',
      '[&[data-vtg-edit-fill=true][data-vtg-edit-bleed=true]]:[inset-inline:calc(-1_*_max(0px,var(--vtg-table-cell-padding-inline)_-_var(--vtg-editor-inset-inline)))]',
      '[&[data-vtg-edit-fill=true][data-vtg-edit-bleed=true]]:[inset-block:calc(var(--vtg-editor-inset-block)_-_var(--vtg-table-cell-padding-block))]',
      '[&[data-vtg-edit-fill=true]>*]:h-full',
      '[&[data-vtg-edit-fill=true][data-vtg-edit-error=tooltip]>span>*]:h-full',
      '[&[data-vtg-edit-fill=true]_textarea]:!h-full',
      '[&[data-vtg-edit-fill=true]_textarea]:!resize-none',
      '[&[data-vtg-edit-fill=true]_textarea]:![line-height:inherit]',
      '[&[data-vtg-edit-fill=true][data-vtg-edit-bleed=true]_textarea]:!py-[calc(var(--vtg-table-cell-padding-block)_-_var(--vtg-editor-inset-block)_-_1px)]',
      '[&[data-vtg-edit-fill=true]_textarea]:!px-[calc(var(--vtg-table-cell-padding-inline)_-_var(--vtg-editor-inset-inline)_-_1px)]',
    ].join(' '),
    editError:
      'block mt-[var(--vtg-editor-error-gap)] text-[length:var(--vtg-editor-error-font-size)] text-[color:var(--vtg-cell-error)] data-[vtg-edit-layout=stable]:basis-full data-[vtg-edit-layout=stable]:min-w-0 data-[vtg-edit-layout=stable]:whitespace-normal data-[vtg-edit-layout=stable]:[contain:inline-size] data-[vtg-edit-error=tooltip]:sr-only',
    editTrigger:
      'group/edit-trigger flex w-full min-w-0 items-center gap-1.5 border-0 bg-transparent p-0 [text-align:inherit] [font:inherit] text-inherit cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
    editTriggerValue: 'block min-w-0 flex-1',
    editTriggerIcon:
      'shrink-0 text-[color:var(--color-primary)] opacity-0 transition-opacity group-hover/cell:opacity-100 group-hover/edit-trigger:opacity-100 group-focus-visible/edit-trigger:opacity-100',
    cellProgressTrack:
      'block min-w-0 flex-1 overflow-hidden h-[var(--vtg-cell-progress-height)] rounded-[var(--vtg-cell-progress-radius)] bg-[color:var(--vtg-cell-progress-trail)]',
    cellProgressBar:
      'block h-full rounded-[var(--vtg-cell-progress-radius)] bg-[color:var(--color-primary)] [&[data-status=success]]:bg-[color:var(--vtg-cell-success)] [&[data-status=warning]]:bg-[color:var(--vtg-cell-warning)] [&[data-status=error]]:bg-[color:var(--vtg-cell-error)]',
    cellProgressText:
      'shrink-0 tabular-nums text-[length:var(--vtg-cell-progress-font-size)] text-[color:var(--color-on-surface)] [&[data-status=success]]:text-[color:var(--vtg-cell-success)] [&[data-status=error]]:text-[color:var(--vtg-cell-error)] [&>svg]:inline-block [&>svg]:align-middle',

    // ---- 筛选图标相关 ----
    filterIconWrapper: 'shrink-0 ml-1 self-stretch -my-1 -me-2 flex items-center',
    filterIcon:
      'inline-flex items-center justify-center cursor-pointer transition-colors text-xs px-1 self-stretch rounded-md hover:bg-black/6',

    // ---- 筛选下拉相关 ----
    filterDropdown: '',
    filterDropdownList:
      'm-0 p-0 list-none min-w-[calc(120px-2*var(--vtg-table-popup-padding-inline))]',
    filterDropdownItem: 'flex items-center cursor-pointer',
    filterDropdownItemSelected:
      'bg-[color:var(--color-control-item-active-bg)] hover:bg-[color:var(--color-control-item-active-hover-bg)]',
    // antdv 单选与多选选中态一致，无需独立样式
    filterDropdownItemSelectedSingle: '',
    filterDropdownItemHover: 'hover:bg-[color:var(--color-control-item-hover-bg)]',
    // 树形筛选 switcher 图标
    filterDropdownSwitcher:
      'inline-flex items-center justify-center w-6 h-6 cursor-pointer text-[10px] text-[color:var(--color-on-surface)] transition-transform duration-200',
    filterDropdownSwitcherExpanded: 'rotate-0',
    filterDropdownSwitcherCollapsed: '-rotate-90',
    filterDropdownSwitcherNoop: 'cursor-default invisible',
    // 内容包裹层（checkbox + 文字），hover/selected 仅在此
    filterDropdownContentWrapper: 'flex items-center gap-2 px-3 py-[5px] rounded-sm flex-1 min-w-0',
    filterDropdownTreeWrapper: 'pt-2 px-2 pb-0',
    filterDropdownTreeList: 'm-0 p-0 list-none [--vtg-table-filter-tree-indent-size:24px]',
    filterDropdownTreeItem: 'flex items-start cursor-pointer pb-1',
    filterDropdownTreeContentWrapper:
      'flex min-h-6 flex-1 min-w-0 items-center gap-2 rounded-[6px] px-1 py-0',
    filterDropdownTreeItemSelected:
      'bg-[color:var(--color-control-item-active-bg)] hover:bg-[color:var(--color-control-item-active-bg)]',
    filterDropdownTreeItemMatched: 'font-medium',
    filterDropdownTreeCheckAll: 'flex items-center w-full mb-1 ms-1',
    filterDropdownActions:
      'flex items-center justify-between gap-2 px-2 py-2 border-t border-[color:var(--color-default)]',
    // antdv 底部按钮使用默认 Button 样式，无需额外覆盖
    filterDropdownResetButton: '',
    filterDropdownConfirmButton: '',
    filterDropdownSearch: 'p-2 border-b border-[color:var(--color-default)]',
    filterDropdownSearchField: [
      'flex items-center gap-1 px-[11px] h-[32px] min-w-[140px]',
      'rounded-[6px] border border-[color:var(--color-default)] bg-[color:var(--color-surface)]',
      'transition-[border-color,box-shadow] hover:border-[#4096ff]',
      'focus-within:border-[#4096ff] focus-within:shadow-[0_0_0_2px_rgba(5,145,255,0.1)]',
    ].join(' '),
    filterDropdownSearchIcon:
      'inline-flex shrink-0 items-center justify-center text-[14px] text-black/25',
    filterDropdownSearchInput: [
      'w-auto min-w-[140px] shrink grow-0 basis-auto h-[22px] px-0 border-0 bg-transparent rounded-none',
      'text-[length:14px] leading-[22px] shadow-none',
      'focus:border-transparent',
      'placeholder:text-black/25',
    ].join(' '),
    filterDropdownListEmpty:
      'px-3 py-2 text-center text-[length:12px] leading-5 text-black/25 select-none cursor-default',

    // ---- 空状态相关 ----
    emptyWrapper:
      'my-[var(--vtg-table-empty-margin-block)] flex flex-col items-center justify-center text-center',
    emptyIcon: [
      'mb-[var(--vtg-table-empty-image-margin-bottom)]',
      'h-[var(--vtg-table-empty-image-height)]',
      'opacity-[var(--vtg-table-empty-image-opacity)]',
      '[&>svg]:mx-auto [&>svg]:h-full [&>svg]:w-auto',
    ].join(' '),
    emptyText:
      'm-0 text-[length:var(--vtg-table-font-size)] leading-[var(--vtg-table-line-height)] text-[color:var(--color-text-disabled)]',

    // ---- 加载状态相关 ----
    loadingSpinner:
      'inline-flex items-center justify-center text-[length:20px] leading-none text-[color:var(--color-primary)]',

    // ---- 行选中背景 ----
    tdSelected: 'bg-[color:var(--vtg-table-row-selected-bg)]',
    tdRowHover: 'bg-[color:var(--vtg-table-row-hover-bg)]',
    tdRowSelectedHover: 'bg-[color:var(--vtg-table-row-selected-hover-bg)]',

    // ---- 行拖拽排序 ----
    trDragging: 'opacity-50',
    trDropAbove: '[&>td]:shadow-[inset_0_2px_0_0_var(--vtg-table-row-drop-indicator-color)]',
    trDropBelow: '[&>td]:shadow-[inset_0_-2px_0_0_var(--vtg-table-row-drop-indicator-color)]',

    // ---- 选择下拉相关 ----
    selectionDropdown: '',
    selectionDropdownItem:
      'flex items-center cursor-pointer px-3 py-[5px] rounded-sm hover:bg-[color:var(--color-control-item-hover-bg)]',
    selectionExtra:
      'inline-flex items-center justify-center cursor-pointer ml-0.5 text-[10px] text-[color:var(--color-sorter-icon)] hover:text-[color:var(--color-primary)] transition-colors',

    // ---- 标题/页脚/摘要行 ----
    title: [
      'bg-[color:var(--vtg-table-header-bg)]',
      'text-[color:var(--vtg-table-text-color)]',
    ].join(' '),
    footer: [
      'bg-[color:var(--vtg-table-header-bg)]',
      'text-[color:var(--vtg-table-text-color)]',
    ].join(' '),
    summary: '',
    summaryRow: 'bg-[color:var(--vtg-table-header-bg)]',
    summaryCell: [
      'font-semibold',
      'bg-[color:var(--vtg-table-header-bg)]',
      'text-[color:var(--vtg-table-text-color)]',
      'border-b border-[color:var(--vtg-table-border-color)]',
    ].join(' '),

    // ---- 固定列/固定表头 ----
    headerWrapper: 'overflow-hidden',
    bodyWrapper: 'overflow-auto',
    fixedCell: 'sticky z-[2] bg-inherit',
    fixedDividerLeft: '',
    fixedDividerRight: [
      '[background-image:linear-gradient(var(--vtg-table-header-split-color),var(--vtg-table-header-split-color))]',
      '[background-size:1px_1.6em] [background-repeat:no-repeat] [background-position:left_center]',
      'before:!bg-transparent',
    ].join(' '),
    fixedShadowLeft: [
      'after:absolute after:top-0 after:bottom-[-1px] after:right-0 after:w-[30px]',
      'after:translate-x-full after:pointer-events-none',
      'after:shadow-[inset_10px_0_8px_-8px_rgba(0,0,0,0.08)]',
      'before:!bg-transparent',
    ].join(' '),
    fixedShadowRight: [
      'after:absolute after:top-0 after:bottom-[-1px] after:left-0 after:w-[30px]',
      'after:-translate-x-full after:pointer-events-none',
      'after:shadow-[inset_-10px_0_8px_-8px_rgba(0,0,0,0.08)]',
      'before:!bg-transparent',
    ].join(' '),
    fixedShadowLeftHidden: 'after:shadow-none',
    fixedShadowRightHidden: 'after:shadow-none',

    // ---- 展开行 ----
    expandIcon: [
      'relative inline-flex h-[17px] w-[17px] shrink-0 items-center justify-center',
      'origin-center scale-[0.941176] p-0 leading-[17px]',
      'rounded-[6px] border border-[color:var(--vtg-table-border-color,#d9d9d9)]',
      'bg-[color:var(--vtg-table-bg,#fff)] text-[color:var(--vtg-table-text-color)]',
      'cursor-pointer align-sub select-none transition-[border-color,background-color,color] duration-200',
      'hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)]',
      'focus:border-[color:var(--color-primary)] focus:text-[color:var(--color-primary)]',
      'active:border-[color:var(--color-primary)] active:text-[color:var(--color-primary)]',
      'before:absolute before:left-[3px] before:right-[3px] before:top-[7px] before:h-px',
      "before:bg-current before:content-['']",
      'after:absolute after:bottom-[3px] after:left-[7px] after:top-[3px] after:w-px',
      "after:origin-center after:bg-current after:content-['']",
      'after:transition-transform after:duration-200',
    ].join(' '),
    expandIconExpanded: 'after:scale-y-0',
    expandIconCollapsed: 'after:scale-y-100',
    expandIconSpaced:
      'cursor-default border-transparent bg-transparent before:hidden after:hidden invisible',
    expandIconDisabled:
      'cursor-default border-transparent bg-transparent before:hidden after:hidden invisible',
    expandIconSymbol: 'hidden',
    expandIconSymbolExpanded: '',
    expandIconSymbolCollapsed: '',
    treeExpandIcon: [
      'relative me-2 inline-flex h-[17px] w-[17px] shrink-0 items-center justify-center',
      'origin-center scale-[0.941176] p-0 leading-[17px]',
      'rounded-[6px] border border-[color:var(--vtg-table-border-color,#d9d9d9)]',
      'bg-[color:var(--vtg-table-bg,#fff)] text-[color:var(--vtg-table-text-color)]',
      'cursor-pointer align-sub select-none transition-[border-color,background-color,color] duration-200',
      'hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)]',
      'focus:border-[color:var(--color-primary)] focus:text-[color:var(--color-primary)]',
      'active:border-[color:var(--color-primary)] active:text-[color:var(--color-primary)]',
      'before:absolute before:left-[3px] before:right-[3px] before:top-[7px] before:h-px',
      "before:bg-current before:content-['']",
      'after:absolute after:bottom-[3px] after:left-[7px] after:top-[3px] after:w-px',
      "after:origin-center after:bg-current after:content-['']",
      'after:transition-transform after:duration-200',
    ].join(' '),
    treeExpandIconExpanded: 'after:scale-y-0',
    treeExpandIconCollapsed: 'after:scale-y-100',
    treeExpandIconSpaced:
      'me-2 cursor-default border-transparent bg-transparent before:hidden after:hidden invisible',
    treeExpandIconDisabled:
      'me-2 cursor-default border-transparent bg-transparent before:hidden after:hidden invisible',
    treeExpandIconSymbol: 'hidden',
    treeExpandIconLoading:
      'before:hidden after:hidden [&>span]:text-[length:12px] [&>span]:animate-spin motion-reduce:[&>span]:animate-none',
    treeExpandIconError: 'before:hidden after:hidden text-[color:var(--color-error)]',
    treeExpandIconSymbolExpanded: '',
    treeExpandIconSymbolCollapsed: '',
    expandedRow: '',
    expandedRowCell: 'bg-[color:var(--vtg-table-expanded-row-bg,#fafafa)]',

    // ---- 列拖拽调整宽度 ----
    resizeHandle: '',
  },
  variants: {
    // 编辑单元格拿不到表格的 size，通过根节点上的变量继承当前尺寸的单元格内边距。
    size: {
      large: {
        root: '[--vtg-table-cell-padding-block:var(--vtg-table-cell-padding-block-lg)] [--vtg-table-cell-padding-inline:var(--vtg-table-cell-padding-inline-lg)]',
      },
      middle: {
        root: '[--vtg-table-cell-padding-block:var(--vtg-table-cell-padding-block-md)] [--vtg-table-cell-padding-inline:var(--vtg-table-cell-padding-inline-md)]',
      },
      small: {
        root: '[--vtg-table-cell-padding-block:var(--vtg-table-cell-padding-block-sm)] [--vtg-table-cell-padding-inline:var(--vtg-table-cell-padding-inline-sm)]',
      },
    },
    bordered: {
      true: {
        root: 'border border-[color:var(--vtg-table-border-color)] rounded-[8px] overflow-hidden',
        table: '',
        th: 'border-r border-[color:var(--vtg-table-border-color)] last:border-r-0 before:hidden',
        td: 'border-r border-[color:var(--vtg-table-border-color)] last:border-r-0',
        tbody: '[&:not([data-vtg-preserve-last-border])>tr:last-child>td]:border-b-0',
        title: 'border-b border-[color:var(--vtg-table-border-color)]',
        footer: 'border-t border-[color:var(--vtg-table-border-color)]',
        summaryCell: 'border-r border-[color:var(--vtg-table-border-color)] last:border-r-0',
      },
    },
    striped: {
      true: {
        td: 'group-even/row:bg-[rgba(0,0,0,0.02)]',
        tdSelected: 'group-even/row:bg-[color:var(--vtg-table-row-selected-bg)]',
        tdRowHover: 'group-even/row:bg-[color:var(--vtg-table-row-hover-bg)]',
        tdRowSelectedHover: 'group-even/row:bg-[color:var(--vtg-table-row-selected-hover-bg)]',
      },
    },
    hoverable: {
      true: {},
    },
    loading: {
      true: {
        table: 'opacity-50 pointer-events-none select-none',
      },
    },
  },
  compoundSlots: [
    {
      slots: ['th', 'td', 'title', 'footer', 'summaryCell'],
      size: 'large',
      class:
        'px-[var(--vtg-table-cell-padding-inline-lg)] py-[var(--vtg-table-cell-padding-block-lg)]',
    },
    {
      slots: ['th', 'td', 'title', 'footer', 'summaryCell'],
      size: 'middle',
      class:
        'px-[var(--vtg-table-cell-padding-inline-md)] py-[var(--vtg-table-cell-padding-block-md)]',
    },
    {
      slots: ['th', 'td', 'title', 'footer', 'summaryCell'],
      size: 'small',
      class:
        'px-[var(--vtg-table-cell-padding-inline-sm)] py-[var(--vtg-table-cell-padding-block-sm)]',
    },
  ],
  defaultVariants: {
    size: 'large',
    bordered: false,
    striped: false,
    hoverable: true,
  },
} as const satisfies ThemeConfig

// ---------- 类型导出 ----------

export type AntdvTableSlots = keyof typeof antdvTableTheme.slots

export type AntdvTableVariantProps = {
  size?: 'large' | 'middle' | 'small'
  bordered?: boolean
  striped?: boolean
  hoverable?: boolean
}

/** 窄类型：保留 `as const` 的字面量 slot key，供 resolver 返回。 */
export type AntdvTableThemeConfig = typeof antdvTableTheme
