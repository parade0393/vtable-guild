import { createCustomEqual } from 'fast-equals'

// Built-in comparators know how to read Map entries, Date values, etc. A subclass may also
// carry private state that those comparisons cannot see.
function hasComparableState(value: unknown): boolean {
  if (value === null || typeof value !== 'object') return true
  const prototype = Object.getPrototypeOf(value)
  if (prototype === null || prototype === Object.prototype) return true
  const tag = Object.prototype.toString.call(value).slice(8, -1)
  const builtin = Object.getOwnPropertyDescriptor(globalThis, tag)?.value
  if (typeof builtin !== 'function') return false
  if (prototype === builtin.prototype) return true
  // structuredClone can create snapshots in another realm with different intrinsic prototypes.
  const constructor = Object.getOwnPropertyDescriptor(prototype, 'constructor')?.value
  return (
    typeof constructor === 'function' &&
    constructor.prototype === prototype &&
    Function.prototype.toString.call(constructor) === Function.prototype.toString.call(builtin)
  )
}

const compare = createCustomEqual({
  circular: true,
  strict: true,
  createInternalComparator: (equals) => (a, b, _keyA, _keyB, _parentA, _parentB, state) =>
    Object.is(a, b) || (hasComparableState(a) && hasComparableState(b) && equals(a, b, state)),
})

export function equalClonedDrafts<T extends object>(draft: T, baseline: T): boolean {
  return (
    draft === baseline ||
    (hasComparableState(draft) && hasComparableState(baseline) && compare(draft, baseline))
  )
}
