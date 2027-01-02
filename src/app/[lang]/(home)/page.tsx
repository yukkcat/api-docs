import { localizePath, type Locale } from '@/lib/i18n';
import { apiConsoleUrl, shopUrl } from '@/lib/shared';
import {
  ArrowRight,
  ExternalLink,
  ImageIcon,
  MessageSquareText,
  ShoppingBag,
  Video,
  Volume2,
} from 'lucide-react';
import type { Metadata } from 'next';
import Link from 'next/link';

const copy = {
  'zh-CN': {
    title: 'Klong API 接口文档',
    description: 'OpenAI 兼容接口与 Gemini 协议',
    console: 'API 控制台',
    shop: '购买额度',
    sections: [
      ['图像接口', 'GPT Image、香蕉 3（8K / 透明 / 超分 / 分层）、即梦 Seedream 与 Grok Imagine'],
      ['视频接口', '全系 28 款模型总览：Seedance、Wan / HappyWan、Grok、MiniMax H3、MAGI 2.5 & MAGI-2 与 Muse'],
      ['音频接口', 'Seed Audio 1.5 文本朗读与视频/音频/图像全模态配音（音频分组，按实际输出整秒结算）'],
      ['对话接口', 'Chat Completions、Responses 与 Claude Messages'],
    ],
  },
  en: {
    title: 'Klong API Documentation',
    description: 'OpenAI-compatible API and Gemini protocol',
    console: 'API Console',
    shop: 'Buy Credits',
    sections: [
      ['Image API', 'GPT Image, Nano Banana 3 (8K / Alpha / Upscale / Layers), Seedream, and Grok Imagine'],
      ['Video API', '28 video models: Seedance, Wan / HappyWan, Grok, MiniMax H3, MAGI 2.5 & MAGI-2, and Muse'],
      ['Audio API', 'Seed Audio 1.5 text reading and multimodal video/audio/image dubbing (billed per output second)'],
      ['Chat API', 'Chat Completions, Responses, and Claude Messages'],
    ],
  },
} satisfies Record<Locale, {
  title: string;
  description: string;
  console: string;
  shop: string;
  sections: [string, string][];
}>;

const sections = [
  { href: '/docs/image/overview', icon: ImageIcon },
  { href: '/docs/video/overview', icon: Video },
  { href: '/docs/audio/seed-audio', icon: Volume2 },
  { href: '/docs/chat/chat-completions', icon: MessageSquareText },
] as const;

export default async function HomePage({ params }: PageProps<'/[lang]'>) {
  const { lang } = await params;
  const locale = lang as Locale;
  const text = copy[locale];

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col px-5 py-14 sm:px-8 sm:py-20">
      <section className="border-b border-fd-border pb-10">
        <h1 className="max-w-3xl text-3xl font-semibold tracking-normal text-fd-foreground sm:text-4xl">
          {text.title}
        </h1>
        <p className="mt-4 text-base text-fd-muted-foreground">
          {text.description}
          <span aria-hidden="true"> · </span>
          <code className="rounded bg-fd-muted px-1.5 py-1 font-mono text-sm text-fd-foreground">
            https://api.klong.lat/v1
          </code>
        </p>
        <div className="mt-7 flex flex-wrap gap-3">
          <a
            href={apiConsoleUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-fd-primary px-4 text-sm font-medium text-fd-primary-foreground transition-opacity hover:opacity-90"
          >
            {text.console}
            <ExternalLink className="size-4" />
          </a>
          <a
            href={shopUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex h-10 items-center gap-2 rounded-lg border border-fd-border bg-fd-background px-4 text-sm font-medium text-fd-foreground transition-colors hover:bg-fd-accent"
          >
            <ShoppingBag className="size-4" />
            {text.shop}
          </a>
        </div>
      </section>

      <section className="grid gap-3 pt-8 sm:grid-cols-2" aria-label={locale === 'zh-CN' ? '文档分类' : 'Documentation sections'}>
        {sections.map((section, index) => {
          const Icon = section.icon;
          const [title, description] = text.sections[index];

          return (
            <Link
              key={section.href}
              href={localizePath(locale, section.href)}
              prefetch
              className="group flex min-h-32 items-start gap-4 rounded-lg border border-fd-border bg-fd-card p-5 transition-colors hover:border-fd-primary/45 hover:bg-fd-accent/55"
            >
              <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-fd-muted text-fd-primary">
                <Icon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-3 font-semibold text-fd-foreground">
                  {title}
                  <ArrowRight className="size-4 shrink-0 text-fd-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-fd-primary" />
                </span>
                <span className="mt-2 block text-sm leading-6 text-fd-muted-foreground">{description}</span>
              </span>
            </Link>
          );
        })}
      </section>
    </main>
  );
}

export async function generateMetadata({ params }: PageProps<'/[lang]'>): Promise<Metadata> {
  const { lang } = await params;
  const text = copy[lang as Locale];

  return {
    title: text.title,
    description: `${text.description}: https://api.klong.lat/v1`,
  };
}
