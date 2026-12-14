import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  /* business card finishes used to be separate products; they are now the "Type" option of one */
  async redirects() {
    return ["matte", "gloss", "spot-uv", "foil", "kraft", "rounded", "linen"].map((type) => ({
      source: `/shop/business-cards/${type}`,
      destination: `/shop/business-cards/cards?type=${type}`,
      permanent: true,
    }));
  },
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
