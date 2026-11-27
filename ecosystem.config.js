module.exports = {
  apps: [
    // -------------------------------------------------------------
    // 1. FRONTEND WEB APP (Static SPA Server on Port 3007)
    // -------------------------------------------------------------
    {
      name: 'sama-warga-web',
      cwd: 'C:/MyWorkspaces/source_code/masa-digital/e-warga-Premium-2026/apps/web',
      script: 'server.js',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 3007
      }
    },

    // -------------------------------------------------------------
    // 2. EXPRESS BACKEND API (Node.js on Port 4000)
    // -------------------------------------------------------------
    {
      name: 'sama-warga-api',
      cwd: 'C:/MyWorkspaces/source_code/masa-digital/e-warga-Premium-2026/apps/api',
      script: 'dist/index.js',
      env_file: 'C:/MyWorkspaces/source_code/masa-digital/e-warga-Premium-2026/apps/api/.env',
      instances: 1,
      exec_mode: 'fork',
      env: {
        NODE_ENV: 'production',
        PORT: 4000
      }
    }
  ]
};