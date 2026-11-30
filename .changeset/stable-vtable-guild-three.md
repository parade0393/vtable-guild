---
'@vtable-guild/vtable-guild': major
---

Release VTable Guild 3.0 as the stable version of the features developed in the 2.9 alpha series. It brings schema queries and LightFilter, remote request orchestration, persisted column settings, lazy tree loading, and row and cell editing. Click-to-edit is opt-in and supports keyboard interaction, validation, and customizable editors in both presets.

When upgrading from 2.8.1, review custom filters, selection callbacks, and boolean cell rendering. `clearFilters()` submits by default, `selectedRows` follows selected-key order, and default boolean cells render `true` or `false` as text. Projects upgrading from an early alpha should also review the query layout and `search` field configuration.

See the [2.x to 3.x migration guide](https://parade0393.github.io/vtable-guild/en/guide/migration-v2-to-v3) for changes and upgrade examples.
