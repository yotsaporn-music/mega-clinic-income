/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: {
    serverComponentsExternalPackages: ['bcryptjs', 'xlsx'],
  },
  // ป้องกัน Next.js pre-render API routes ที่ต้องการ env vars
  output: 'standalone',
}

module.exports = nextConfig
