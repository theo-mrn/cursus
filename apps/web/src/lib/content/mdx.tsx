import "server-only";
import { compile, runSync } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import type { MDXComponents } from "mdx/types";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import rehypePrettyCode, { type Options as PrettyCodeOptions } from "rehype-pretty-code";

const prettyCode: PrettyCodeOptions = {
  theme: { light: "github-light", dark: "github-dark-dimmed" },
  keepBackground: false,
  defaultLang: { block: "bash", inline: "plaintext" },
};

/**
 * Compilation MDX -> JS, mise en cache par contenu source :
 * une modification du fichier change la clé, donc recompile automatiquement.
 */
async function compileMdx(source: string) {
  "use cache";
  const file = await compile(source, {
    outputFormat: "function-body",
    remarkPlugins: [remarkGfm],
    rehypePlugins: [rehypeSlug, [rehypePrettyCode, prettyCode]],
  });
  return String(file);
}

export async function MdxContent({ source, components }: { source: string; components: MDXComponents }) {
  const code = await compileMdx(source);
  const { default: Content } = runSync(code, { ...runtime, baseUrl: import.meta.url });
  return <Content components={components} />;
}
