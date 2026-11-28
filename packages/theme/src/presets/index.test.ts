import { describe, expect, it } from 'vitest'
import { resolveBuiltInLocale, resolveBuiltInTableLocale, resolveThemePreset } from './index'
import { tableTheme } from '../table'
import { resolvePaginationThemePreset } from '../pagination'

describe('theme presets', () => {
  it('exposes complete preset structures for supported UI libraries', () => {
    for (const name of ['antdv', 'element-plus'] as const) {
      const preset = resolveThemePreset(name)

      expect(preset.table.slots.root).toBeTruthy()
      expect(preset.button?.slots.root).toBeTruthy()
      expect(preset.checkbox?.slots.root).toBeTruthy()
      expect(preset.radio?.slots.root).toBeTruthy()
      expect(preset.input?.slots.root).toBeTruthy()
      expect(preset.tooltip?.slots.content).toBeTruthy()
      expect(preset.scrollbar?.slots.root).toBeTruthy()
      expect(preset.toolbar?.slots.actions).toBeTruthy()
      expect(preset.locales['zh-CN'].toolbar?.reload).toBe('刷新')
      expect(preset.locales['en-US'].toolbar?.fullScreen).toBe('Full screen')
      expect(preset.table.defaultVariants?.size).toBeTruthy()
      // scroll.y: 'auto' 自动高度布局 slots 必须两套预设同时具备。
      expect(preset.table.slots.rootAutoHeight).toContain('flex-col')
      expect(preset.table.slots.rootAutoHeight).toContain('h-full')
      expect(preset.table.slots.wrapperAutoHeight).toContain('flex-col')
      expect(preset.table.slots.wrapperAutoHeight).toContain('overflow-hidden')
      const bordered = preset.table.variants?.bordered?.true as Record<string, string>
      expect(bordered.tbody).toContain(':not([data-vtg-preserve-last-border])')
      expect(preset.locales['zh-CN'].table.header.sortTriggerAsc).toBeTruthy()
      expect(preset.locales['en-US'].table.filterDropdown.confirmText).toBeTruthy()
    }
  })

  it.each(['antdv', 'element-plus'] as const)(
    'gives %s edit cells a stable layout that depends on the size padding variable',
    (name) => {
      const table = resolveThemePreset(name).table
      expect(table.slots.editSizer).toContain('invisible')
      expect(table.slots.editControl).toContain('var(--vtg-table-cell-padding-block)')
      // The inline bleed is applied to the control inside the contained layer, never to the layer.
      expect(table.slots.editControl).toContain('var(--vtg-editor-min-inline-size)')
      expect(table.slots.editControl).toContain(
        '[&[data-vtg-edit-layout=stable]>*]:mx-[calc(-1_*_var(--vtg-edit-bleed-inline,0px))]',
      )
      expect(table.slots.editError).toContain('data-[vtg-edit-error=tooltip]:sr-only')
      for (const [size, suffix] of [
        ['large', 'lg'],
        ['middle', 'md'],
        ['small', 'sm'],
      ] as const) {
        const variant = table.variants?.size?.[size] as Record<string, string>
        expect(variant.root).toContain(
          `[--vtg-table-cell-padding-block:var(--vtg-table-cell-padding-block-${suffix})]`,
        )
        expect(variant.root).toContain(
          `[--vtg-table-cell-padding-inline:var(--vtg-table-cell-padding-inline-${suffix})]`,
        )
      }
    },
  )

  it('resolves built-in locales and keeps the default table theme aligned with the antdv preset', () => {
    expect(resolveBuiltInTableLocale('antdv', 'en-US')?.header.sortTriggerAsc).toBeTruthy()
    expect(resolveBuiltInLocale('element-plus', 'zh-CN')?.table.empty.text).toBeTruthy()
    expect(tableTheme).toBe(resolveThemePreset('antdv').table)
  })
  it('resolves pagination themes and wording for each preset', () => {
    expect(resolvePaginationThemePreset('element-plus')).toBe(
      resolveThemePreset('element-plus').pagination,
    )
    expect(resolvePaginationThemePreset()).toBe(resolveThemePreset('antdv').pagination)
    expect(resolveBuiltInLocale('element-plus', 'zh-CN')?.pagination?.jump_to).toBe('前往')
    expect(resolveBuiltInLocale('antdv', 'zh-CN')?.pagination?.jump_to).toBe('跳至')
    expect(resolveBuiltInLocale('element-plus', 'en-US')?.pagination?.items_per_page).toBe('/page')
  })

  it.each(['antdv', 'element-plus'] as const)(
    'provides %s jump templates for configurable pager counts in both built-in locales',
    (preset) => {
      const english = resolveBuiltInLocale(preset, 'en-US')?.pagination
      const chinese = resolveBuiltInLocale(preset, 'zh-CN')?.pagination
      expect(english?.prev_pages?.replace('{count}', '7')).toBe('Previous 7 pages')
      expect(english?.next_pages?.replace('{count}', '19')).toBe('Next 19 pages')
      expect(chinese?.prev_pages?.replace('{count}', '7')).toBe('向前 7 页')
      expect(chinese?.next_pages?.replace('{count}', '19')).toBe('向后 19 页')
    },
  )
})
