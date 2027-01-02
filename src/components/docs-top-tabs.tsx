'use client';

import Link from 'next/link';
import { cn } from '@/lib/cn';
import { localizePath, type Locale } from '@/lib/i18n';
import { SidebarTabsDropdown } from 'fumadocs-ui/components/sidebar/tabs/dropdown';
import type { LayoutTab } from 'fumadocs-ui/layouts/shared';
import {
  ImageIcon,
  MessageSquareText,
  Video,
  Volume2,
  type LucideIcon,
} from 'lucide-react';

type DocsSection = {
  title: Record<Locale, string>;
  description: Record<Locale, string>;
  icon: LucideIcon;
  href?: string;
  prefix?: string;
  paths?: readonly string[];
};

const tabs: DocsSection[] = [
  {
    title: { 'zh-CN': '图像接口', en: 'Image API' },
    description: { 'zh-CN': '全系总览、GPT Image、香蕉、Seedream 与 Grok', en: 'Overview, GPT Image, Banana, Seedream, and Grok' },
    href: '/docs/image/overview',
    prefix: '/docs/image',
    paths: [
      '/docs/image/overview',
      '/docs/image/gpt-image-2',
      '/docs/image/nano-banana-3',
      '/docs/image/nano-banana',
      '/docs/image/gemini',
      '/docs/image/seedream',
      '/docs/image/grok',
      '/docs/image/async-tasks',
      '/docs/image/new-api-plugin',
      '/docs/image/openai-parameters',
      '/docs/image/openai-chat-responses',
    ],
    icon: ImageIcon,
  },
  {
    title: { 'zh-CN': '视频接口', en: 'Video API' },
    description: { 'zh-CN': '全系 28 款总览、Seedance、Wan、Grok、MAGI 2.5 / MAGI-2、H3 与 Muse', en: '28-model overview, Seedance, Wan, Grok, MAGI 2.5 / MAGI-2, H3, and Muse' },
    href: '/docs/video/overview',
    prefix: '/docs/video',
    paths: [
      '/docs/video/overview',
      '/docs/video/new-api-plugin',
      '/docs/video/seedance',
      '/docs/video/seedance/per-second/seedance2-6',
      '/docs/video/seedance/per-second/seedance2-6-flash',
      '/docs/video/seedance/per-second/seedance2-5',
      '/docs/video/seedance/per-second/seedance2-5-flash',
      '/docs/video/seedance/per-second/seedance2-0',
      '/docs/video/seedance/per-second/seedance2-0-fast',
      '/docs/video/seedance/per-second/seedance2-0-mini',
      '/docs/video/seedance/eco/seedance2-6-eco',
      '/docs/video/seedance/eco/seedance2-5-eco',
      '/docs/video/seedance/fixed/seedance2-6-flash-fixed',
      '/docs/video/seedance/fixed/seedance2-5-fixed',
      '/docs/video/seedance/fixed/seedance2-5-flash-fixed',
      '/docs/video/seedance/fixed/seedance2-0-fixed',
      '/docs/video/seedance/fixed/seedance2-0-fast-fixed',
      '/docs/video/wan',
      '/docs/video/wan-series/happywan-full',
      '/docs/video/wan-series/happywan',
      '/docs/video/wan-series/happywan-fixed',
      '/docs/video/wan-series/wan-3-0',
      '/docs/video/magi',
      '/docs/video/magi-series/magi2-5-fixed',
      '/docs/video/magi-series/magi2-fixed',
      '/docs/video/magi-series/magi2',
      '/docs/video/kling',
      '/docs/video/gemini',
      '/docs/video/pixverse',
      '/docs/video/grok',
      '/docs/video/h3',
      '/docs/video/muse',
      '/docs/video/upscale',
    ],
    icon: Video,
  },
  {
    title: { 'zh-CN': '音频接口', en: 'Audio API' },
    description: { 'zh-CN': 'Seed Audio 1.5 文本朗读与全模态视频配音', en: 'Seed Audio 1.5 speech synthesis and multimodal video dubbing' },
    href: '/docs/audio/seed-audio',
    prefix: '/docs/audio',
    paths: [
      '/docs/audio/seed-audio',
    ],
    icon: Volume2,
  },
  {
    title: { 'zh-CN': '对话接口', en: 'Chat API' },
    description: { 'zh-CN': 'OpenAI 与 Claude 对话', en: 'OpenAI and Claude chat' },
    href: '/docs/chat/chat-completions',
    prefix: '/docs/chat',
    paths: [
      '/docs/chat/chat-completions',
      '/docs/chat/responses',
      '/docs/chat/claude-messages',
    ],
    icon: MessageSquareText,
  },
];

export function DocsSidebarTabs({ lang }: { lang: Locale }) {
  const options: LayoutTab[] = tabs.map((tab) => {
    const Icon = tab.icon;
    const disabled = !tab.href;

    return {
      title: tab.title[lang],
      description: tab.description[lang],
      url: tab.href ? localizePath(lang, tab.href) : '#',
      urls: new Set(tab.paths?.map((path) => localizePath(lang, path))),
      icon: (
        <span className="flex size-full items-center justify-center rounded-md bg-fd-primary/10 text-fd-primary">
          <Icon className="size-4" />
        </span>
      ),
      props: disabled
        ? {
            'aria-disabled': true,
            className: 'pointer-events-none opacity-45',
          }
        : undefined,
    };
  });

  return <SidebarTabsDropdown className="md:hidden" options={options} />;
}

export function DocsTopTabs({ lang, section }: { lang: Locale; section: string }) {
  return (
    <nav
      aria-label={lang === 'zh-CN' ? '文档分类' : 'Documentation sections'}
      className="sticky top-(--fd-docs-row-3) z-[5] hidden h-12 self-start overflow-x-auto border-b bg-fd-background/95 px-6 pt-3 backdrop-blur [grid-area:main] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:flex xl:px-8"
    >
      <div className="flex min-w-max flex-row items-end gap-5 md:gap-6">
        {tabs.map((tab) => {
          if (!tab.href || !tab.prefix) {
            return (
              <span
                key={tab.title.en}
                aria-disabled="true"
                className="inline-flex cursor-default border-b-2 border-transparent pb-1.5 text-sm font-medium text-fd-muted-foreground/55 text-nowrap"
              >
                {tab.title[lang]}
              </span>
            );
          }

          const href = localizePath(lang, tab.href);
          const active = tab.prefix === `/docs/${section}`;

          return (
            <Link
              key={href}
              href={href}
              prefetch
              className={cn(
                'inline-flex border-b-2 border-transparent pb-1.5 text-sm font-medium text-nowrap text-fd-muted-foreground transition-colors hover:text-fd-accent-foreground',
                active && 'border-fd-primary text-fd-primary',
              )}
            >
              {tab.title[lang]}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
