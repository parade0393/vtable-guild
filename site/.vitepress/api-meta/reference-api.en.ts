import { referenceApiTablesEnCore } from './reference-api.en.core'
import { referenceApiTablesEnFeatures } from './reference-api.en.features'
import { composableApiTablesEn } from './composable-api.en'
import { schemaQueryApiTablesEn } from './schema-query-api.en'
import type { ReferenceApiTable } from './types'

/** English tables for `@api: reference <id>` on pages under `site/en/`. */
export const referenceApiTablesEn = {
  ...composableApiTablesEn,
  ...schemaQueryApiTablesEn,
  ...referenceApiTablesEnCore,
  ...referenceApiTablesEnFeatures,
} satisfies Record<string, ReferenceApiTable>
