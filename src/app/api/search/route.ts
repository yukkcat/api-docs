import { source } from '@/lib/source';
import { createDocsSearchTokenizer } from '@/lib/search-tokenizer';
import { createFromSource } from 'fumadocs-core/search/server';

export const revalidate = false;

export const { staticGET: GET } = createFromSource(source, {
  buildIndex: async (page) => ({
    title: page.data.title,
    description: page.data.description,
    url: page.url,
    id: `${page.url}#page`,
    structuredData: page.data.structuredData,
  }),
  localeMap: {
    en: {
      language: 'english',
    },
    'zh-CN': {
      components: {
        tokenizer: createDocsSearchTokenizer(),
      },
    },
  },
});
