import { spawnSync } from 'node:child_process';
import { build } from 'vite';

process.env.NEXT_TELEMETRY_DISABLED = '1';
// 兼容页使用独立的资源前缀，不把旧引擎打入主编辑器。
await build({ base: '/classic/' });
const result = spawnSync(process.execPath, ['node_modules/next/dist/bin/next', 'build', '--webpack'], {
  stdio: 'inherit',
});
process.exitCode = result.status ?? 1;
