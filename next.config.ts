import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Oude adressen van voor de splitsing in portfolio en GTA 6.
  redirects: async () => [
    { source: "/albums/:path*", destination: "/gta/albums/:path*", permanent: false },
    { source: "/fotos", destination: "/gta/fotos", permanent: false },
  ],
};

export default nextConfig;
