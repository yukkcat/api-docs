import type { ComponentPropsWithoutRef } from 'react';
import defaultMdxComponents from 'fumadocs-ui/mdx';
import type { MDXComponents } from 'mdx/types';

function ResponsiveTable({ className, ...props }: ComponentPropsWithoutRef<'table'>) {
  return (
    <div className="fd-table-scroll my-6 w-full max-w-full overflow-x-auto rounded-lg border border-fd-border bg-fd-card">
      <table className={className} {...props} />
    </div>
  );
}

export function getMDXComponents(components?: MDXComponents) {
  return {
    ...defaultMdxComponents,
    table: ResponsiveTable,
    ...components,
  } satisfies MDXComponents;
}

export const useMDXComponents = getMDXComponents;

declare global {
  type MDXProvidedComponents = ReturnType<typeof getMDXComponents>;
}
