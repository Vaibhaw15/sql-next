/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  webpack: (config) => {
    // sql.js ships its WASM as a separate file; we resolve it from CDN at
    // runtime via locateFile in the client, so we only need to make sure
    // the empty fs/crypto modules don't blow up the build.
    config.resolve.fallback = {
      ...config.resolve.fallback,
      fs: false,
      path: false,
      crypto: false,
    };
    return config;
  },
};

export default nextConfig;
