import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { defineConfig } from 'vitepress'
import { apiDirectivesPlugin, expandApiDirectives } from './utils/expandApiDirectives'
import type { DocLang } from './api-meta/types'
import { expandCodeSnippets } from './utils/expandCodeSnippets'

// dev / build 都经 `pnpm --filter @vtable-guild/site` 在 site 目录下运行。
const siteRoot = process.cwd()

// 导航 / 侧边栏与 locale 相关，分别挂在各 locale 的 themeConfig 下；
// sitemap/head/构建选项与 locale 无关，留在顶层。
const ignoreDeadLinks = [/^\/play\//, /^\/perf\//]
const legacyDocsUrl = 'https://parade0393.github.io/vtable-guild/v2/'

const zhTheme = {
  nav: [
    { text: '首页', link: '/' },
    { text: '指南', link: '/guide/' },
    { text: '对比', link: '/comparison/' },
    { text: 'API', link: '/guide/api-reference' },
    { text: 'Playground', link: '/play/', target: '_blank' },
    { text: '性能对照', link: '/perf/', target: '_blank' },
    {
      text: '3.x',
      items: [
        { text: '3.x 文档', link: '/' },
        { text: '2.x 文档', link: legacyDocsUrl, target: '_self', noIcon: true },
      ],
    },
  ],
  sidebar: {
    '/guide/': [
      {
        text: '入门',
        items: [
          { text: '指南概览', link: '/guide/' },
          { text: '为什么选择 vtable-guild', link: '/guide/why' },
          { text: '快速开始', link: '/guide/getting-started' },
          { text: '安装与使用', link: '/guide/installation' },
          { text: '从 ant-design-vue 迁移', link: '/guide/migration-from-antd' },
          { text: '从 2.x 升级到 3.x', link: '/guide/migration-v2-to-v3' },
          { text: '包导入与样式', link: '/guide/package-consumption' },
        ],
      },
      {
        text: '功能',
        items: [
          { text: '排序', link: '/guide/sorting' },
          { text: '分页', link: '/guide/pagination' },
          { text: '远程数据与请求管理', link: '/guide/remote-data' },
          { text: '查询提交与参数转换', link: '/guide/query' },
          { text: '筛选', link: '/guide/filtering' },
          { text: '行选择', link: '/guide/selection' },
          { text: '批量操作提示条', link: '/guide/selection-alert' },
          { text: '单元格展示与枚举', link: '/guide/cell-display' },
          { text: '远程字典与选项复用', link: '/guide/dictionary' },
          { text: '字段渲染器', link: '/guide/cell-render' },
          { text: '展开行', link: '/guide/expandable-rows' },
          { text: '树形表格', link: '/guide/tree-table' },
          { text: '表格实例与定位', link: '/guide/table-instance' },
          { text: '固定列', link: '/guide/fixed-columns' },
          { text: '虚拟滚动', link: '/guide/virtualization' },
          { text: '列宽拖拽', link: '/guide/column-resize' },
          { text: '列显示与列顺序', link: '/guide/column-display' },
          { text: '工具栏与业务扩展', link: '/guide/toolbar' },
          { text: '行拖拽排序', link: '/guide/row-drag-sort' },
          { text: '多级表头与合并', link: '/guide/grouped-and-merged-cells' },
          { text: '标题与摘要行', link: '/guide/title-footer-summary' },
          { text: '自定义行与插槽', link: '/guide/api-wiring-and-slots' },
          { text: '编辑', link: '/guide/editing' },
          { text: 'Schema 查询区', link: '/guide/schema-query' },
          { text: '列级编辑与控件', link: '/guide/editable-columns' },
          { text: '外部表单与明细', link: '/guide/detail-form' },
        ],
      },
      {
        text: '主题系统',
        items: [
          { text: '三层主题覆盖', link: '/guide/theme-overrides' },
          { text: 'Table CSS 变量参考', link: '/guide/theme-tokens' },
          { text: 'ui Slot 参考', link: '/guide/ui-slots-reference' },
          { text: '预设与语言', link: '/guide/presets-and-locales' },
        ],
      },
      {
        text: '参考',
        items: [
          { text: '为什么这样设计', link: '/guide/architecture' },
          { text: 'API Reference', link: '/guide/api-reference' },
          { text: '类型参考', link: '/guide/type-reference' },
        ],
      },
      {
        text: 'AI 工具',
        items: [{ text: 'LLMs.txt', link: '/guide/llms-txt' }],
      },
    ],
    '/comparison/': [
      {
        text: '对比',
        items: [
          { text: '功能对比总览', link: '/comparison/' },
          { text: '增强与独有能力', link: '/comparison/enhancements' },
        ],
      },
    ],
  },
  socialLinks: [{ icon: 'github', link: 'https://github.com/parade0393/vtable-guild' }],
  outline: {
    level: [2, 3] as [number, number],
  },
}

// 英文站与中文站页面一一对应；新增页面时两边的 sidebar 一起加。
const enTheme = {
  nav: [
    { text: 'Home', link: '/en/' },
    { text: 'Guide', link: '/en/guide/' },
    { text: 'Comparison', link: '/en/comparison/' },
    { text: 'API', link: '/en/guide/api-reference' },
    { text: 'Playground', link: '/play/', target: '_blank' },
    { text: 'Benchmarks', link: '/perf/', target: '_blank' },
    {
      text: '3.x',
      items: [
        { text: '3.x documentation', link: '/en/' },
        { text: '2.x documentation', link: `${legacyDocsUrl}en/`, target: '_self', noIcon: true },
      ],
    },
    { text: '中文', link: '/', rel: 'alternate' },
  ],
  sidebar: {
    '/en/guide/': [
      {
        text: 'Getting started',
        items: [
          { text: 'Overview', link: '/en/guide/' },
          { text: 'Why vtable-guild', link: '/en/guide/why' },
          { text: 'Getting started', link: '/en/guide/getting-started' },
          { text: 'Installation and usage', link: '/en/guide/installation' },
          { text: 'Migrating from ant-design-vue', link: '/en/guide/migration-from-antd' },
          { text: 'Upgrade from 2.x to 3.x', link: '/en/guide/migration-v2-to-v3' },
          { text: 'Package imports and styles', link: '/en/guide/package-consumption' },
        ],
      },
      {
        text: 'Features',
        items: [
          { text: 'Sorting', link: '/en/guide/sorting' },
          { text: 'Pagination', link: '/en/guide/pagination' },
          { text: 'Remote data and requests', link: '/en/guide/remote-data' },
          { text: 'Query submission', link: '/en/guide/query' },
          { text: 'Filtering', link: '/en/guide/filtering' },
          { text: 'Row selection', link: '/en/guide/selection' },
          { text: 'Selection alert', link: '/en/guide/selection-alert' },
          { text: 'Cell display and enums', link: '/en/guide/cell-display' },
          { text: 'Remote dictionaries', link: '/en/guide/dictionary' },
          { text: 'Field renderers', link: '/en/guide/cell-render' },
          { text: 'Expandable rows', link: '/en/guide/expandable-rows' },
          { text: 'Tree table', link: '/en/guide/tree-table' },
          { text: 'Table instance', link: '/en/guide/table-instance' },
          { text: 'Fixed columns', link: '/en/guide/fixed-columns' },
          { text: 'Virtual scrolling', link: '/en/guide/virtualization' },
          { text: 'Column resizing', link: '/en/guide/column-resize' },
          { text: 'Column display and order', link: '/en/guide/column-display' },
          { text: 'Toolbar', link: '/en/guide/toolbar' },
          { text: 'Row drag sorting', link: '/en/guide/row-drag-sort' },
          { text: 'Grouped headers and merged cells', link: '/en/guide/grouped-and-merged-cells' },
          { text: 'Title, footer and summary', link: '/en/guide/title-footer-summary' },
          { text: 'Custom rows and slots', link: '/en/guide/api-wiring-and-slots' },
          { text: 'Editing', link: '/en/guide/editing' },
          { text: 'Schema query', link: '/en/guide/schema-query' },
          { text: 'Column editors', link: '/en/guide/editable-columns' },
          { text: 'Detail forms', link: '/en/guide/detail-form' },
        ],
      },
      {
        text: 'Theming',
        items: [
          { text: 'Three-layer theme overrides', link: '/en/guide/theme-overrides' },
          { text: 'Table CSS variables', link: '/en/guide/theme-tokens' },
          { text: 'ui slot reference', link: '/en/guide/ui-slots-reference' },
          { text: 'Presets and locales', link: '/en/guide/presets-and-locales' },
        ],
      },
      {
        text: 'Reference',
        items: [
          { text: 'Design rationale', link: '/en/guide/architecture' },
          { text: 'API Reference', link: '/en/guide/api-reference' },
          { text: 'Type reference', link: '/en/guide/type-reference' },
        ],
      },
      {
        text: 'AI tools',
        items: [{ text: 'LLMs.txt', link: '/en/guide/llms-txt' }],
      },
    ],
    '/en/comparison/': [
      {
        text: 'Comparison',
        items: [
          { text: 'Feature comparison', link: '/en/comparison/' },
          { text: 'Enhancements and extras', link: '/en/comparison/enhancements' },
        ],
      },
    ],
  },
  socialLinks: [{ icon: 'github', link: 'https://github.com/parade0393/vtable-guild' }],
  outline: {
    level: [2, 3] as [number, number],
  },
}

export default defineConfig({
  base: '/vtable-guild/',
  cleanUrls: true,
  // /play/ 与 /perf/ 是独立构建的应用，部署时才拷进 .vitepress/dist，
  // 不在 VitePress 的页面图里，死链检查要跳过。
  ignoreDeadLinks,
  sitemap: {
    // VitePress 1.6 的 sitemap 生成不拼接 base（SitemapStream 会丢弃 hostname 里的路径），
    // 用 transformItems 手动补 /vtable-guild/ 前缀，保证 URL 与实际部署路径一致。
    hostname: 'https://parade0393.github.io/vtable-guild',
    transformItems: (items) =>
      items.map((item) => ({
        ...item,
        url: `/vtable-guild/${item.url.replace(/^\//, '')}`,
        links: item.links?.map((link) => ({
          ...link,
          url: `/vtable-guild/${link.url.replace(/^\//, '')}`,
        })),
      })),
  },
  head: [
    // head 里的 href 不会自动拼 base，要手写 /vtable-guild/ 前缀。
    // SVG 优先；.png 给不认 SVG favicon 的浏览器（Safari）兜底。
    ['link', { rel: 'icon', type: 'image/svg+xml', href: '/vtable-guild/favicon.svg' }],
    [
      'link',
      { rel: 'icon', type: 'image/png', sizes: '32x32', href: '/vtable-guild/favicon-32x32.png' },
    ],
    ['link', { rel: 'apple-touch-icon', href: '/vtable-guild/apple-touch-icon.png' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:site_name', content: 'vtable-guild' }],
    ['meta', { name: 'twitter:card', content: 'summary' }],
  ],
  // VitePress 从顶层主题配置读取搜索提供方并为各语言生成索引。
  themeConfig: {
    search: { provider: 'local' },
    logo: { light: '/logo.svg', dark: '/logo-dark.svg', alt: 'vtable-guild' },
  },
  locales: {
    root: {
      label: '中文',
      lang: 'zh-CN',
      title: 'vtable-guild',
      description: '面向 ant-design-vue 和 element-plus 用户的高性能表格替换方案。',
      themeConfig: zhTheme,
    },
    en: {
      label: 'English',
      lang: 'en-US',
      title: 'vtable-guild',
      description:
        'A high-performance Vue table replacement for ant-design-vue and element-plus users, with built-in virtual scrolling.',
      themeConfig: enTheme,
    },
  },
  markdown: {
    config: apiDirectivesPlugin(siteRoot),
  },
  vite: {
    ssr: {
      // 强制让 Vite 打包工作区包，而不是交给 Node 外部化——
      // 避免 SSR 构建阶段的 ESM 解析问题。
      noExternal: ['@vtable-guild/vtable-guild'],
    },
  },
  buildEnd(siteConfig) {
    // ---- llms.txt / llms-full.txt ----
    // Agent（Claude Code / Codex 等）不浏览 VitePress 站点，只抓纯文本。
    // 构建时把全部文档页的 markdown 原文汇总成两个 LLM 友好文件写进 outDir。
    const outDir = siteConfig.outDir
    const siteUrl = 'https://parade0393.github.io/vtable-guild'
    interface DocPage {
      url: string
      title: string
      description: string
      body: string
      lang: 'zh' | 'en'
    }

    const collect = (dir: string, recursive = true): string[] => {
      try {
        return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
          e.isDirectory()
            ? recursive
              ? collect(join(dir, e.name))
              : []
            : e.name.endsWith('.md')
              ? [join(dir, e.name)]
              : [],
        )
      } catch {
        return []
      }
    }

    const parseFrontmatter = (raw: string) => {
      const fm = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?/.exec(raw)
      if (!fm) return { meta: {} as Record<string, string>, body: raw }
      const meta: Record<string, string> = {}
      for (const line of fm[1].split('\n')) {
        const m = /^(title|description):\s*(.+)$/.exec(line.trim())
        if (m) meta[m[1]] = m[2].trim()
      }
      return { meta, body: raw.slice(fm[0].length) }
    }

    const titleFrom = (meta: Record<string, string>, body: string, file: string) =>
      meta.title || /^#\s+(.+)$/m.exec(body)?.[1]?.trim() || file

    // 展开示例和类型声明，供 llms-full.txt 使用。
    const expandDemoSyntax = (body: string, lang: DocLang): string => {
      body = expandApiDirectives(expandCodeSnippets(body, siteRoot), siteRoot, lang)

      // 移除 <Demo ...> / </Demo> 组件标签（VitePress 自定义组件，agent 无法解析）
      // 但保留对应的 demo 文件引用（已经被上面的 <<< 展开）。
      // 属性顺序与数量不固定（src 后可能跟 :min-height 等），闭合标签也常与开标签分行，
      // 所以开标签、闭合标签分别整块移除。
      body = body.replace(/<Demo\b[^>]*\/?>/g, '').replace(/<\/Demo>/g, '')

      return body
    }

    const sources: Array<{
      dir: string
      urlPrefix: string
      lang: 'zh' | 'en'
      /** 是否递归子目录。英文站根只收 index.md，不能把 en/guide 再收一遍 */
      recursive?: boolean
      /** frontmatter 无 title、正文无标题时使用的条目名（layout: home 的页面） */
      title?: string
    }> = [
      { dir: join(siteRoot, 'guide'), urlPrefix: 'guide', lang: 'zh' },
      { dir: join(siteRoot, 'comparison'), urlPrefix: 'comparison', lang: 'zh' },
      {
        dir: join(siteRoot, 'en'),
        urlPrefix: 'en',
        lang: 'en',
        recursive: false,
        title: 'vtable-guild',
      },
      { dir: join(siteRoot, 'en', 'guide'), urlPrefix: 'en/guide', lang: 'en' },
      { dir: join(siteRoot, 'en', 'comparison'), urlPrefix: 'en/comparison', lang: 'en' },
    ]
    const pages: DocPage[] = []

    for (const { dir, urlPrefix, lang, recursive, title } of sources) {
      for (const file of collect(dir, recursive)) {
        const raw = readFileSync(file, 'utf8')
        const { meta, body } = parseFrontmatter(raw)
        const rel = file.slice(dir.length + 1).replace(/\.md$/, '')
        const url = urlPrefix + (rel === 'index' ? '' : `/${rel}`)
        pages.push({
          url: `${siteUrl}/${url}`,
          title: title ?? titleFrom(meta, body, rel),
          description: meta.description || '',
          body: expandDemoSyntax(body, lang),
          lang,
        })
      }
    }
    // 根首页（layout: home）
    const homeRaw = readFileSync(join(siteRoot, 'index.md'), 'utf8')
    const home = parseFrontmatter(homeRaw)
    pages.unshift({
      url: siteUrl,
      title: 'vtable-guild',
      description:
        home.meta.description || '面向 ant-design-vue 和 element-plus 用户的高性能表格替换方案。',
      body: expandDemoSyntax(home.body, 'zh'),
      lang: 'zh',
    })

    const zhPages = pages.filter((p) => p.lang === 'zh')
    const enPages = pages.filter((p) => p.lang === 'en')

    const llmsTxt = [
      '# vtable-guild',
      '',
      '> 面向 ant-design-vue 和 element-plus 用户的高性能 Vue 表格组件：内置纵向/横向虚拟滚动、固定列、行拖拽排序与三层主题系统。API 与 ant-design-vue Table 对齐。',
      '',
      'Docs are available in Chinese and English with the same pages. 文档提供中文与英文两个版本，页面一一对应。',
      '',
      '## 中文文档',
      '',
      ...zhPages.map((p) => `- [${p.title}](${p.url})${p.description ? `: ${p.description}` : ''}`),
      '',
      '## English docs',
      '',
      ...enPages.map((p) => `- [${p.title}](${p.url})${p.description ? `: ${p.description}` : ''}`),
      '',
      '## For coding agents',
      '',
      `- Full docs in one file: ${siteUrl}/llms-full.txt`,
      `- Repository: https://github.com/parade0393/vtable-guild`,
      '',
    ].join('\n')

    const llmsFullTxt = [
      '# vtable-guild — full documentation',
      '',
      '> 面向 ant-design-vue 和 element-plus 用户的高性能 Vue 表格组件。以下为全部文档页的 markdown 原文。',
      '',
      ...pages.flatMap((p) => ['---', `<!-- page: ${p.url} -->`, '', p.body.trim(), '']),
    ].join('\n')

    writeFileSync(join(outDir, 'llms.txt'), llmsTxt)
    writeFileSync(join(outDir, 'llms-full.txt'), llmsFullTxt)
  },
})
