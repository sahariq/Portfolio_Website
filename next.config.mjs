/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // File Explorer lists folders by reading public/files at request time. Next only ships
  // the files it can see a route import, and it can't see a folder read with fs.readdir,
  // so without this the folder would be missing on the deployed server (and every
  // Explorer folder would look empty there while working fine locally).
  outputFileTracingIncludes: {
    "/api/files": ["./public/files/**/*"],
  },
}

export default nextConfig
