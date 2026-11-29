import "server-only";
import { compile, runSync } from "@mdx-js/mdx";
import * as runtime from "react/jsx-runtime";
import type { MDXComponents } from "mdx/types";
import remarkGfm from "remark-gfm";
import rehypeSlug from "rehype-slug";
import rehypePrettyCode, { type Options as PrettyCodeOptions } from "rehype-pretty-code";

const prettyCode: PrettyCodeOptions = {
  theme: { light: "github-light", dark: "github-dark-default" },
  keepBackground: false,
  defaultLang: { block: "bash", inline: "plaintext" },
};

type HastNode = {
  type: string;
  tagName?: string;
  properties?: Record<string, unknown>;
  children?: HastNode[];
  value?: string;
};

const textOf = (n: HastNode): string => (n.type === "text" ? (n.value ?? "") : (n.children ?? []).map(textOf).join(""));

/** Déplace le titre d'un bloc de code (```yaml title="pod.yaml") sur le <pre>, pour l'afficher dans son en-tête. */
function rehypeCodeTitle() {
  const walk = (node: HastNode) => {
    if (node.tagName === "figure" && node.properties && "dataRehypePrettyCodeFigure" in node.properties) {
      const children = node.children ?? [];
      const title = children.find((c) => c.properties && "dataRehypePrettyCodeTitle" in c.properties);
      const pre = children.find((c) => c.tagName === "pre");
      if (title && pre) {
        pre.properties = { ...pre.properties, dataTitle: textOf(title) };
        node.children = children.filter((c) => c !== title);
      }
    }
    node.children?.forEach(walk);
  };
  return (tree: HastNode) => walk(tree);
}

/**
 * Compilation MDX -> JS, mise en cache par contenu source :
 * une modification du fichier change la clé, donc recompile automatiquement.
 */
async function compileMdx(source: string) {
  "use cache";
  const file = await compile(source, {
    outputFormat: "function-body",
    remarkPlugins: [remarkGfm],
    rehypePlugins: [rehypeSlug, [rehypePrettyCode, prettyCode], rehypeCodeTitle],
  });
  return String(file);
}

export async function MdxContent({ source, components }: { source: string; components: MDXComponents }) {
  const code = await compileMdx(source);
  const { default: Content } = runSync(code, { ...runtime, baseUrl: import.meta.url });
  return <Content components={components} />;
}
