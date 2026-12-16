import type { NextConfig } from "next";

// Every page shows live, per-user data, so the Cache Components mode that
// create-next-app enables is left off and pages render on each request.
const nextConfig: NextConfig = {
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
