import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // En dev, le site s'ouvre aussi sur http://127.0.0.1:3000 (sinon Next refuse le rechargement à chaud et la page ne s'hydrate pas).
  allowedDevOrigins: ["127.0.0.1"],
  // Contenu des cours : paquet TypeScript du monorepo, compilé avec l'app.
  transpilePackages: ["@cursus/content"],
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
