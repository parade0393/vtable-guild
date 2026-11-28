import { createRouter, createWebHashHistory } from 'vue-router'

export const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    {
      path: '/pro-schema',
      name: 'pro-schema',
      component: () => import('./pages/ProSchemaPage.vue'),
    },
    { path: '/pro-table', name: 'pro-table', component: () => import('./pages/ProTablePage.vue') },
    {
      path: '/enterprise',
      name: 'enterprise',
      component: () => import('./pages/EnterprisePage.vue'),
    },
    {
      path: '/toolbar',
      name: 'toolbar',
      component: () => import('./pages/ToolbarPage.vue'),
    },
    {
      path: '/column-settings',
      name: 'column-settings',
      component: () => import('./pages/ColumnSettingsPage.vue'),
    },
    {
      path: '/pagination',
      name: 'pagination',
      component: () => import('./pages/PaginationPage.vue'),
    },
    {
      path: '/',
      redirect: '/basic',
    },
    {
      path: '/pro-data',
      name: 'pro-data',
      component: () => import('./pages/ProDataPage.vue'),
    },
    {
      path: '/basic',
      name: 'basic',
      component: () => import('./pages/BasicPage.vue'),
    },
    {
      path: '/filter',
      name: 'filter',
      component: () => import('./pages/FilterPage.vue'),
    },
    {
      path: '/selection',
      name: 'selection',
      component: () => import('./pages/SelectionPage.vue'),
    },
    {
      path: '/sort',
      name: 'sort',
      component: () => import('./pages/SortPage.vue'),
    },
    {
      path: '/header-alignment',
      name: 'header-alignment',
      component: () => import('./pages/HeaderAlignmentPage.vue'),
    },
    {
      path: '/edit-layout',
      name: 'edit-layout',
      component: () => import('./pages/EditLayoutPage.vue'),
    },
    {
      path: '/drag-sort',
      name: 'drag-sort',
      component: () => import('./pages/DragSortPage.vue'),
    },
    {
      path: '/advanced',
      name: 'advanced',
      component: () => import('./pages/AdvancedPage.vue'),
    },
    {
      path: '/virtual',
      name: 'virtual',
      component: () => import('./pages/VirtualPage.vue'),
    },
    {
      path: '/auto-height',
      name: 'auto-height',
      component: () => import('./pages/AutoHeightPage.vue'),
    },
    {
      path: '/min-width',
      name: 'min-width',
      component: () => import('./pages/MinWidthPage.vue'),
    },
    {
      path: '/tree',
      name: 'tree',
      component: () => import('./pages/TreePage.vue'),
    },
    {
      path: '/perf',
      name: 'perf',
      component: () => import('./pages/PerfPage.vue'),
    },
    {
      path: '/prebuilt',
      name: 'prebuilt',
      component: () => import('./pages/PrebuiltPage.vue'),
    },
    {
      path: '/antdv-full',
      name: 'antdv-full',
      component: () => import('./pages/AntdvFull.vue'),
    },
    {
      path: '/agent-demo',
      name: 'agent-demo',
      component: () => import('./pages/AgentDemoPage.vue'),
    },
  ],
})
