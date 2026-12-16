import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  images: {
    // Disable the Next.js image optimizer entirely (images are served as-is;
    // Sanity's CDN already handles resizing via urlFor()).
    unoptimized: true,
  },
}

export default nextConfig
