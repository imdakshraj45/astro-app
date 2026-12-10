/** @type {import('next').NextConfig} */
const nextConfig = {
  // The AI prediction can take a while on the first request while the local
  // LLM (Ollama) loads the model into memory. Raise the dev proxy timeout so
  // these slow cold-start requests aren't reset with a "socket hang up".
  experimental: {
    proxyTimeout: 300_000, // 5 minutes (ms)
  },
  async rewrites() {
    const backend = process.env.BACKEND_URL || "http://localhost:8000";
    return [{ source: "/api/:path*", destination: `${backend}/api/:path*` }];
  },
};

module.exports = nextConfig;
