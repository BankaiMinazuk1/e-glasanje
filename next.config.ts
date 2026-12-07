import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Biblioteke sa nativnim modulima (bcrypt) i pg drajver se ne pakuju u bundle,
  // vec se ucitavaju direktno iz node_modules na serveru.
  serverExternalPackages: ["bcrypt", "pg"],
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
