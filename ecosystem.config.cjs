module.exports = {
  apps: [
    {
      name: "habarimali",
      cwd: "/var/www/habarimali.com",
      script: "node_modules/next/dist/bin/next",
      args: "start -p 3012 -H 127.0.0.1",
      instances: 1,
      exec_mode: "fork",
      env: {
        NODE_ENV: "production",
        PORT: "3012",
        AUTH_TRUST_HOST: "true",
      },
    },
  ],
};
