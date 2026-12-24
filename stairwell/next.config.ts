import type { NextConfig } from "next";

// STATIC_PREVIEW=1 builds a self-contained folder in /out for sharing a preview.
const preview = process.env.STATIC_PREVIEW === "1";

const nextConfig: NextConfig = {
  ...(preview && { output: "export", assetPrefix: "./" }),
  // A preview is one page with no server behind it, so rooms live in the hash there.
  env: { NEXT_PUBLIC_ROOMS_IN_HASH: preview ? "1" : "" },
  turbopack: {
    rules: {
      "*.css": { loaders: ["@tailwindcss/turbopack"], as: "*.css" },
    },
  },
};

export default nextConfig;
