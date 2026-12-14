import path from 'node:path';
export default {
  webpack(config) {
    config.module.rules.push({
      test: /reze-engine[\\/]dist[\\/]engine\.js$/,
      loader: path.resolve('scripts/reze-gizmo.cjs'),
    });
    return config;
  },
  devIndicators: false,
  poweredByHeader: false,
  productionBrowserSourceMaps: false,
  experimental: { cpus: 3 },
};
