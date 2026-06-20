/** @type {import('next').NextConfig} */
const nextConfig = {
  allowedDevOrigins: ['192.168.227.1'],
  images: {
    remotePatterns: [
      {
        protocol: 'http',
        hostname: 'localhost',
      },
    ],
  },
}

module.exports = nextConfig
