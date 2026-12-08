import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  renameSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs'
import { dirname, relative, resolve } from 'node:path'
import { setTimeout } from 'node:timers/promises'

const packageRoot = resolve(import.meta.dirname, '..')
const sourceDir = resolve(packageRoot, '../theme/css')
const distTargetDir = resolve(packageRoot, 'dist/css')
const packageTargetDir = resolve(packageRoot, 'css')
const classPrefix = (process.env.VTG_CLASS_PREFIX ?? 'vtg').trim().replace(/-+$/, '') || 'vtg'
const sourceDirs = [
  resolve(packageRoot, 'src'),
  resolve(packageRoot, '../core/src'),
  resolve(packageRoot, '../icons/src'),
  resolve(packageRoot, '../table/src'),
  resolve(packageRoot, '../theme/src'),
]

function toPosixPath(path) {
  return path.replaceAll('\\', '/')
}

function listSourceFiles(dir) {
  const result = []
  for (const entry of readdirSync(dir)) {
    const file = resolve(dir, entry)
    const stat = statSync(file)
    if (stat.isDirectory() && !['__tests__', '__mocks__', '__fixtures__'].includes(entry)) {
      result.push(...listSourceFiles(file))
    } else if (
      stat.isFile() &&
      /\.(ts|tsx|js|jsx|vue)$/.test(entry) &&
      !/\.(test|spec|bench|typecheck|d)\.[^.]+$/.test(entry)
    ) {
      result.push(file)
    }
  }
  return result
}

function splitAtTopLevelColon(className) {
  const parts = []
  let bracketDepth = 0
  let parenDepth = 0
  let start = 0

  for (let index = 0; index < className.length; index++) {
    const char = className[index]
    if (char === '[') bracketDepth++
    else if (char === ']') bracketDepth--
    else if (char === '(') parenDepth++
    else if (char === ')') parenDepth--
    else if (char === ':' && bracketDepth === 0 && parenDepth === 0) {
      parts.push(className.slice(start, index))
      start = index + 1
    }
  }

  parts.push(className.slice(start))
  return parts
}

function prefixBaseClass(baseClass) {
  if (!baseClass || baseClass.startsWith('[') || baseClass.startsWith('--')) return baseClass
  if (baseClass.startsWith(`${classPrefix}-`)) return baseClass
  if (baseClass.startsWith(`-${classPrefix}-`)) return baseClass
  if (baseClass.startsWith('!')) return `!${prefixBaseClass(baseClass.slice(1))}`
  if (baseClass.startsWith('-')) return `-${classPrefix}-${baseClass.slice(1)}`
  return `${classPrefix}-${baseClass}`
}

function prefixClassCandidate(candidate) {
  const parts = splitAtTopLevelColon(candidate)
  const baseClass = parts.pop() ?? ''
  parts.push(prefixBaseClass(baseClass))
  return parts.join(':')
}

function buildPrefixedRawContent(sourceFiles) {
  const candidates = new Set()
  for (const file of sourceFiles) {
    const content = readFileSync(file, 'utf8')
    for (const match of content.matchAll(/[!A-Za-z0-9_:/.[\]()%,#>&=*+-]+/g)) {
      const candidate = match[0]
      candidates.add(candidate)
      candidates.add(prefixClassCandidate(candidate))
    }
  }

  return [...candidates].join(' ')
}

function rewriteTokensSource(tokensPath, sourceDirectives) {
  const original = readFileSync(tokensPath, 'utf8')
  const normalized = original.replace(
    /^\uFEFF?(@source.*\r?\n)+/,
    `${sourceDirectives.join('\n')}\n\n`,
  )
  writeFileSync(tokensPath, normalized)
}

function readRuntimeCss(targetDir, options = {}) {
  return applyRuntimeClassPrefix(readFileSync(resolve(targetDir, 'index.css'), 'utf8'), options)
    .replace(/^@import\s+['"].+?['"];\r?\n/gm, '')
    .trim()
}

function applyRuntimeClassPrefix(css, { mode = 'prebuilt' } = {}) {
  if (mode === 'tailwind4') {
    return css.replace(/\.vtg-scrollbar-none/g, '.scrollbar-none')
  }
  if (classPrefix === 'vtg') return css
  return css.replace(/\.vtg-scrollbar-none/g, `.${classPrefix}-scrollbar-none`)
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

function removePlaceholderUtilityRules(css) {
  return css.replace(/(?:^|\n)[^{}]*\{[^{}]*(?:\.\.\.|var\(\.\.\.\))[^{}]*\}\n?/g, '\n')
}

function addTwVariableFallbacks(css) {
  const fallbacks = {
    '--tw-border-spacing-x': '0',
    '--tw-border-spacing-y': '0',
    '--tw-translate-x': '0',
    '--tw-translate-y': '0',
    '--tw-rotate': '0',
    '--tw-skew-x': '0',
    '--tw-skew-y': '0',
    '--tw-scale-x': '1',
    '--tw-scale-y': '1',
    '--tw-pan-x': ' ',
    '--tw-pan-y': ' ',
    '--tw-pinch-zoom': ' ',
    '--tw-ordinal': ' ',
    '--tw-slashed-zero': ' ',
    '--tw-numeric-figure': ' ',
    '--tw-numeric-spacing': ' ',
    '--tw-numeric-fraction': ' ',
    '--tw-ring-inset': ' ',
    '--tw-ring-offset-width': '0px',
    '--tw-ring-offset-color': '#fff',
    '--tw-ring-color': 'rgb(59 130 246 / 0.5)',
    '--tw-ring-offset-shadow': '0 0 #0000',
    '--tw-ring-shadow': '0 0 #0000',
    '--tw-shadow': '0 0 #0000',
    '--tw-shadow-colored': '0 0 #0000',
    '--tw-blur': ' ',
    '--tw-brightness': ' ',
    '--tw-contrast': ' ',
    '--tw-grayscale': ' ',
    '--tw-hue-rotate': ' ',
    '--tw-invert': ' ',
    '--tw-saturate': ' ',
    '--tw-sepia': ' ',
    '--tw-drop-shadow': ' ',
    '--tw-backdrop-blur': ' ',
    '--tw-backdrop-brightness': ' ',
    '--tw-backdrop-contrast': ' ',
    '--tw-backdrop-grayscale': ' ',
    '--tw-backdrop-hue-rotate': ' ',
    '--tw-backdrop-invert': ' ',
    '--tw-backdrop-opacity': ' ',
    '--tw-backdrop-saturate': ' ',
    '--tw-backdrop-sepia': ' ',
    '--tw-content': "''",
  }

  let result = css

  for (const [variable, fallback] of Object.entries(fallbacks)) {
    result = result.replace(
      new RegExp(`var\\(${escapeRegExp(variable)}\\)`, 'g'),
      `var(${variable}, ${fallback})`,
    )
  }

  return result
}

function appendDeclarationIfMissing(body, property, declaration) {
  if (body.includes(`${property}:`)) return body
  const indent = body.match(/\n(\s*)[^\n]+/)?.[1] ?? '    '
  const trimmedBody = body.replace(/\s*$/, '')
  const separator = trimmedBody.endsWith(';') ? '' : ';'

  return `${trimmedBody}${separator}\n${indent}${declaration}`
}

function addBorderStyleUtilities(css) {
  return css.replace(/([^{}]+)\{([^{}]*)\}/g, (match, selector, body) => {
    let nextBody = body

    if (/\bborder-width\s*:/.test(nextBody)) {
      nextBody = appendDeclarationIfMissing(nextBody, 'border-style', 'border-style: solid')
    }

    const sideDeclarations = [
      ['border-top-width', 'border-top-style', 'border-top-style: solid'],
      ['border-right-width', 'border-right-style', 'border-right-style: solid'],
      ['border-bottom-width', 'border-bottom-style', 'border-bottom-style: solid'],
      ['border-left-width', 'border-left-style', 'border-left-style: solid'],
    ]

    for (const [widthProperty, styleProperty, declaration] of sideDeclarations) {
      if (nextBody.includes(`${widthProperty}:`)) {
        nextBody = appendDeclarationIfMissing(nextBody, styleProperty, declaration)
      }
    }

    if (nextBody === body) return match
    return `${selector}{${nextBody}\n}`
  })
}

function postprocessTailwind3Utilities(css) {
  return addBorderStyleUtilities(addTwVariableFallbacks(removePlaceholderUtilityRules(css))).trim()
}

async function buildTailwind3Utilities() {
  const [{ default: postcss }, { default: tailwindcss }] = await Promise.all([
    import('postcss'),
    import('tailwindcss3'),
  ])

  // Test assertions can contain template placeholders that are not runtime class names.
  // Use the same runtime-only source list for Tailwind and the prefixed candidates.
  const sourceFiles = sourceDirs.flatMap(listSourceFiles)
  const content = [
    resolve(packageRoot, 'dist/**/*.{js,mjs}'),
    resolve(packageRoot, '../core/dist/**/*.{js,mjs}'),
    resolve(packageRoot, '../icons/dist/**/*.{js,mjs}'),
    resolve(packageRoot, '../table/dist/**/*.{js,mjs}'),
    resolve(packageRoot, '../theme/dist/**/*.{js,mjs}'),
    ...sourceFiles,
  ].map(toPosixPath)
  content.push({ raw: buildPrefixedRawContent(sourceFiles), extension: 'html' })

  const config = {
    content,
    prefix: `${classPrefix}-`,
    corePlugins: {
      preflight: false,
    },
    theme: {
      extend: {
        colors: {
          surface: 'var(--color-surface)',
          'surface-hover': 'var(--color-surface-hover)',
          elevated: 'var(--color-elevated)',
          'on-surface': 'var(--color-on-surface)',
          muted: 'var(--color-muted)',
          default: 'var(--color-default)',
          primary: 'var(--color-primary)',
          'primary-hover': 'var(--color-primary-hover)',
          'text-disabled': 'var(--color-text-disabled)',
          'control-item-hover-bg': 'var(--color-control-item-hover-bg)',
          'control-item-active-bg': 'var(--color-control-item-active-bg)',
          'control-item-active-hover-bg': 'var(--color-control-item-active-hover-bg)',
        },
      },
    },
  }

  const result = await postcss([tailwindcss(config)]).process('@tailwind utilities;', {
    from: undefined,
  })

  return postprocessTailwind3Utilities(result.css.trim())
}

function writePrebuiltStyleCss(targetDir, utilitiesCss) {
  const prebuiltCss = [
    '/* @vtable-guild/vtable-guild/css/style - Prebuilt complete CSS entry. */',
    readFileSync(resolve(targetDir, 'presets/antdv.css'), 'utf8').trim(),
    readFileSync(resolve(targetDir, 'presets/element-plus.css'), 'utf8').trim(),
    readFileSync(resolve(targetDir, 'transitions.css'), 'utf8').trim(),
    readRuntimeCss(targetDir, { mode: 'prebuilt' }),
    utilitiesCss,
  ]
    .filter(Boolean)
    .join('\n\n')

  writeFileSync(resolve(targetDir, 'style.css'), prebuiltCss)
  writeFileSync(resolve(targetDir, 'tailwind3-utilities.css'), utilitiesCss)
}

function writeTailwind3Css(targetDir) {
  const tailwind3Css = [
    '/* @vtable-guild/vtable-guild/css/tailwind3 - Tailwind CSS 3 source entry. */',
    readFileSync(resolve(targetDir, 'presets/antdv.css'), 'utf8').trim(),
    readFileSync(resolve(targetDir, 'presets/element-plus.css'), 'utf8').trim(),
    readFileSync(resolve(targetDir, 'transitions.css'), 'utf8').trim(),
    readRuntimeCss(targetDir, { mode: 'tailwind4' }),
  ]
    .filter(Boolean)
    .join('\n\n')

  writeFileSync(resolve(targetDir, 'tailwind3.css'), tailwind3Css)
}

function writeTailwind4Css(targetDir) {
  const tailwind4Css = [
    '/* @vtable-guild/vtable-guild/css/tailwind4 - Tailwind CSS 4 source entry. */',
    readFileSync(resolve(targetDir, 'tokens.css'), 'utf8').trim(),
    readFileSync(resolve(targetDir, 'presets/antdv.css'), 'utf8').trim(),
    readFileSync(resolve(targetDir, 'presets/element-plus.css'), 'utf8').trim(),
    readFileSync(resolve(targetDir, 'transitions.css'), 'utf8').trim(),
    readRuntimeCss(targetDir, { mode: 'tailwind4' }),
  ]
    .filter(Boolean)
    .join('\n\n')

  writeFileSync(resolve(targetDir, 'tailwind4.css'), tailwind4Css)
}

function writeCssTypeDeclarations(targetDir) {
  const declaration = 'declare const href: string\n\nexport default href\n'
  const files = [
    'index.d.ts',
    'tokens.d.ts',
    'transitions.d.ts',
    'style.d.ts',
    'tailwind3.d.ts',
    'tailwind3-utilities.d.ts',
    'tailwind4.d.ts',
    'presets/antdv.d.ts',
    'presets/element-plus.d.ts',
  ]

  for (const file of files) {
    writeFileSync(resolve(targetDir, file), declaration)
  }
}

function* listCssFiles(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const file = resolve(dir, entry.name)
    if (entry.isDirectory()) yield* listCssFiles(file)
    else yield file
  }
}

async function replaceCssFile(stagedFile, targetFile) {
  const stagedContent = readFileSync(stagedFile)
  try {
    if (stagedContent.equals(readFileSync(targetFile))) return
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }

  // Windows readers can briefly lock the destination against an atomic rename.
  for (let attempt = 0; ; attempt++) {
    try {
      renameSync(stagedFile, targetFile)
      return
    } catch (error) {
      if (!['EPERM', 'EACCES', 'EBUSY'].includes(error.code) || attempt >= 49) throw error
      await setTimeout(Math.min((attempt + 1) * 10, 100))
    }
  }
}

async function publishCss(stagingDir, targetDir) {
  const publishedFiles = new Set()
  for (const stagedFile of listCssFiles(stagingDir)) {
    const targetFile = resolve(targetDir, relative(stagingDir, stagedFile))
    mkdirSync(dirname(targetFile), { recursive: true })
    await replaceCssFile(stagedFile, targetFile)
    publishedFiles.add(targetFile)
  }

  // Prune stale files only after every current export has been replaced.
  for (const file of listCssFiles(targetDir)) {
    if (!publishedFiles.has(file)) rmSync(file, { force: true })
  }
}

const utilitiesCss = await buildTailwind3Utilities()
const stagedTargets = []

try {
  for (const targetDir of [distTargetDir, packageTargetDir]) {
    mkdirSync(dirname(targetDir), { recursive: true })
    // Sibling staging directories preserve the final @source path depth.
    const stagingDir = mkdtempSync(`${targetDir}.tmp-`)
    stagedTargets.push({ stagingDir, targetDir })
    cpSync(sourceDir, stagingDir, { recursive: true })
  }

  // dist/css is used by local workspace links and legacy paths.
  // Relative paths resolve from packages/vtable-guild/dist/css/tokens.css —
  // `..` = packages/vtable-guild/dist, `../..` = packages/vtable-guild,
  // `../../..` = packages/.
  rewriteTokensSource(resolve(stagedTargets[0].stagingDir, 'tokens.css'), [
    "@source '../index.d.ts';",
    "@source '../index.mjs';",
    "@source '../../../theme/dist';",
    "@source '../../../core/dist';",
    "@source '../../../table/dist';",
    "@source '../../../icons/dist';",
    "@source '../../src';",
    "@source '../../../theme/src';",
    "@source '../../../core/src';",
    "@source '../../../table/src';",
    "@source '../../../icons/src';",
  ])

  // css/ is the published css export target.
  // Relative paths resolve from packages/vtable-guild/css/tokens.css —
  // `..` = packages/vtable-guild, `../..` = packages/.
  rewriteTokensSource(resolve(stagedTargets[1].stagingDir, 'tokens.css'), [
    "@source '../dist';",
    "@source '../../theme/dist';",
    "@source '../../core/dist';",
    "@source '../../table/dist';",
    "@source '../../icons/dist';",
    "@source '../src';",
    "@source '../../theme/src';",
    "@source '../../core/src';",
    "@source '../../table/src';",
    "@source '../../icons/src';",
  ])

  for (const { stagingDir } of stagedTargets) {
    writePrebuiltStyleCss(stagingDir, utilitiesCss)
    writeTailwind3Css(stagingDir)
    writeTailwind4Css(stagingDir)
    writeCssTypeDeclarations(stagingDir)
  }

  // Keep existing exports readable while rebuilding, then replace complete files.
  for (const { stagingDir, targetDir } of stagedTargets) {
    await publishCss(stagingDir, targetDir)
  }
} finally {
  for (const { stagingDir } of stagedTargets) {
    rmSync(stagingDir, { force: true, recursive: true })
  }
}
