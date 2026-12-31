import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname),
  },
  // Plain files in out/ for the desktop shell (desktop/README.md). The website build is unchanged.
  ...(process.env.STORYSYNC_EXPORT === "1" ? { output: "export", trailingSlash: true } : {}),
};

export default nextConfig;
