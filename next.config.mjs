/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // three.js examples/jsm (OrbitControls, RoomEnvironment) are ESM — Next 15
  // handles this out of the box; transpilePackages added defensively.
  transpilePackages: ["three"],
  eslint: {
    // ESLint isn't part of this project's deps (libraries are user-managed),
    // so don't let an absent config block `next build`. TypeScript errors
    // still fail the build, which is what we want.
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
