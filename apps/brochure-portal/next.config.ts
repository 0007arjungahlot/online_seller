import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Future Supabase image domain — uncomment when backend is ready:
  // images: { domains: ['your-project.supabase.co'] },

  // Allows importing from packages/shared in monorepo
  transpilePackages: ['@open-seller/shared'],
};

export default nextConfig;
