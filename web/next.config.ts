import type { NextConfig } from "next"

const nextConfig: NextConfig = {
  experimental: {
    // Enables forbidden() for role-based 403s in the dashboard.
    authInterrupts: true,
  },
}

export default nextConfig
