/// <reference types="node" />
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { transform } from 'lightningcss'
import { describe, expect, it } from 'vitest'

const packageRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

describe('published CSS build', () => {
  it('emits minifiable CSS with both presets and every table density', () => {
    execFileSync(process.execPath, [resolve(packageRoot, 'scripts/copy-theme-css.mjs')], {
      cwd: packageRoot,
      env: { ...process.env, VTG_CLASS_PREFIX: 'vtg' },
      stdio: 'pipe',
    })

    for (const directory of ['css', 'dist/css']) {
      for (const entry of ['style.css', 'tailwind3-utilities.css']) {
        const filename = resolve(packageRoot, directory, entry)
        const code = readFileSync(filename)
        const css = code.toString('utf8')

        // Test-only arbitrary classes must never become published CSS utilities.
        expect(css).not.toContain('--vtg-css-test-only')
        expect(css).not.toContain('${')
        expect(() => transform({ filename, code, minify: true })).not.toThrow()

        for (const suffix of ['lg', 'md', 'sm']) {
          for (const axis of ['block', 'inline']) {
            expect(css).toContain(`var(--vtg-table-cell-padding-${axis}-${suffix})`)
          }
        }

        if (entry === 'style.css') {
          expect(css).toContain("[data-vtg-preset='antdv']")
          expect(css).toContain("[data-vtg-preset='element-plus']")
        }
      }
    }
  }, 30_000)
})

// A valid test-only utility proves exclusion without relying only on the original syntax error.
// [--vtg-css-test-only:123px]
