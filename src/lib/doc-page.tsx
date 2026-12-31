import { getMDXComponents } from '@/components/mdx';
import { gitConfig } from '@/lib/shared';
import { getPageMarkdownUrl, source } from '@/lib/source';
import type { Metadata } from 'next';
import { createRelativeLink } from 'fumadocs-ui/mdx';
import { DocsBody, DocsDescription, DocsPage, DocsTitle } from 'fumadocs-ui/page';
import {
  MarkdownCopyButton,
  ViewOptionsPopover,
} from 'fumadocs-ui/layouts/docs/page';
import { localizePath } from './i18n';

export type DocPageData = (typeof source)['$inferPage'];

function formatLastUpdated(date: Date, locale?: string): string {
  const formatted = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
  return locale === 'en' ? `Last updated: ${formatted}` : `最后更新：${formatted}`;
}

export function DocPageContent({ page }: { page: DocPageData }) {
  const MDX = page.data.body;
  const markdownUrl = getPageMarkdownUrl(page).url;
  const lastModified = page.data.lastModified ? new Date(page.data.lastModified) : undefined;

  return (
    <DocsPage
      toc={page.data.toc}
      full={page.data.full}
      lastUpdate={lastModified}
      tableOfContent={{ style: 'clerk' }}
      className="md:pt-20 xl:pt-24 max-w-[1280px]"
    >
      <DocsTitle>{page.data.title}</DocsTitle>
      <DocsDescription className="mb-0">{page.data.description}</DocsDescription>
      <div className="flex flex-row flex-wrap gap-2 items-center justify-between border-b pb-6">
        <div className="flex flex-row gap-2 items-center">
          <MarkdownCopyButton markdownUrl={markdownUrl} />
          <ViewOptionsPopover
            markdownUrl={markdownUrl}
            githubUrl={`https://github.com/${gitConfig.user}/${gitConfig.repo}/blob/${gitConfig.branch}/${gitConfig.docsContentDir}/${page.path}`}
          />
        </div>
        {lastModified && (
          <time
            dateTime={lastModified.toISOString()}
            className="text-xs text-fd-muted-foreground"
          >
            {formatLastUpdated(lastModified, page.locale)}
          </time>
        )}
      </div>
      <DocsBody>
        <MDX
          components={getMDXComponents({
            a: createRelativeLink(source, page),
          })}
        />
      </DocsBody>
    </DocsPage>
  );
}

export function getDocPageMetadata(page: DocPageData): Metadata {
  const path = `/docs/${page.slugs.join('/')}`;

  return {
    title: page.data.title,
    description: page.data.description,
    alternates: {
      languages: {
        en: localizePath('en', path),
        'zh-CN': localizePath('zh-CN', path),
      },
    },
  };
}
