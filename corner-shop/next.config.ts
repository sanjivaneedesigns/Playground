import type { NextConfig } from "next";

// STATIC_PREVIEW=1 builds a self-contained folder in /out for sharing a preview.
const preview = process.env.STATIC_PREVIEW === "1";

const nextConfig: NextConfig = {
  ...(preview && { output: "export", assetPrefix: "./" }),
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
