module.exports = {
  apps: [{
    name: 'cms-site',
    cwd: __dirname,
    script: 'apps/api/dist/server.js',
    instances: 1,
    exec_mode: 'fork',
    autorestart: true,
    max_memory_restart: '512M',
    time: true,
    env: { NODE_ENV: 'production' },
  }],
};
