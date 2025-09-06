import { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // Set the root directory for Turbopack to the current project directory
  turbopack: {
    root: __dirname,
  },
  // Optional: Add other configurations if needed
  // e.g., experimental features or custom webpack settings
  // experimental: {
  //   turbopack: true, // Explicitly enable Turbopack if needed
  // },
};

export default nextConfig;