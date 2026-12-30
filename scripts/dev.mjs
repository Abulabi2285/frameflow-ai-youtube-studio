import { spawn } from 'node:child_process';

const children = [
  spawn('node', ['server/index.js'], { stdio: 'inherit' }),
  spawn('npx', ['vite', '--host', '0.0.0.0', '--port', '5173'], { stdio: 'inherit' }),
];

const shutdown = () => {
  for (const child of children) {
    child.kill('SIGTERM');
  }
  process.exit(0);
};

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
