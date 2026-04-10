/**
 * PM2 ecosystem config для BidFox
 * Запуск: pm2 start ecosystem.config.cjs
 */

module.exports = {
  apps: [
    {
      name: 'bidfox-api',
      script: 'server/index.js',
      cwd: __dirname,
      interpreter: 'node',
      env: { NODE_ENV: 'production' },
    },
    {
      name: 'bidfox-front',
      script: 'node_modules/.bin/serve',
      args: ['-s', 'dist', '-l', '3000'],
      cwd: __dirname,
      env: { NODE_ENV: 'production' },
    },
  ],
};
