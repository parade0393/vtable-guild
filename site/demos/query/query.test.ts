import { afterEach, describe, expect, it } from 'vitest'
import { flushPromises, mount, type VueWrapper } from '@vue/test-utils'
import { createVTableGuild } from '@vtable-guild/vtable-guild'
import BasicDemo from './basic.vue'
import SubmitEntryDemo from './submit-entry.vue'

const wrappers: VueWrapper[] = []
afterEach(() => wrappers.splice(0).forEach((wrapper) => wrapper.unmount()))

describe.each(['antdv', 'element-plus'] as const)('query docs with %s', (themePreset) => {
  it('shows the component result for each page form submission and reset', async () => {
    const wrapper = mount(SubmitEntryDemo, {
      attachTo: document.body,
      global: { plugins: [createVTableGuild({ themePreset })] },
    })
    wrappers.push(wrapper)
    const entry = (name: string) => wrapper.get(`[data-testid="query-submit-entry-${name}"]`)
    const expectStatus = (result: string, count: number) => {
      expect(entry('result').text()).toBe(result)
      expect(entry('callbacks').text()).toBe(String(count))
      expect(entry('events').text()).toBe(String(count))
    }

    expect(wrapper.findAll('button')).toHaveLength(2)
    expectStatus('尚未调用', 0)
    await entry('submit').trigger('click')
    await flushPromises()
    expectStatus('false', 0)

    await entry('input').setValue('  Vue  ')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expectStatus('true', 1)
    expect(JSON.parse(entry('params').text())).toEqual({ keyword: 'Vue' })

    await entry('reset').trigger('click')
    await flushPromises()
    expect((entry('input').element as HTMLInputElement).value).toBe('')
    expectStatus('false', 1)
  })

  it('queries only on submit, resubmits identical values, and resets the current page', async () => {
    const wrapper = mount(BasicDemo, {
      global: { plugins: [createVTableGuild({ themePreset })] },
    })
    wrappers.push(wrapper)
    await flushPromises()
    expect(wrapper.get('[role="status"]').text()).toContain('请求 1 次')
    await wrapper.get('input[type="search"]').setValue('苏')
    expect(wrapper.get('[role="status"]').text()).toContain('请求 1 次')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('tbody').text()).toContain('苏晚')
    expect(wrapper.get('tbody').text()).not.toContain('陈嘉')
    await wrapper.get('form').trigger('submit')
    await flushPromises()
    expect(wrapper.get('[role="status"]').text()).toContain('请求 3 次')
    const reset = wrapper.findAll('button').find((button) => button.text() === '重置并查询')!
    await reset.trigger('click')
    await flushPromises()
    await wrapper.get('button[title="2"]').trigger('click')
    await flushPromises()
    expect(wrapper.get('tbody').text()).toContain('周野')
    await reset.trigger('click')
    await flushPromises()
    expect(wrapper.get('tbody').text()).toContain('陈嘉')
    expect(wrapper.get('[role="status"]').text()).toContain('请求 6 次')
  })
})
