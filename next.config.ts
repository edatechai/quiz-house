import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  output: 'standalone',
  //basePath: '/house', // Required for production (nginx proxies /house/ to this app)
  trailingSlash: true,
  reactCompiler: true,
};

export default nextConfig;
