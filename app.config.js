// Adds settings on top of app.json. EXPO_PUBLIC_BASE_URL is set only when the web
// version is built for GitHub Pages, which serves it under /Living-Outside-CABFAB.
module.exports = ({ config }) => ({
  ...config,
  experiments: { ...config.experiments, ...(process.env.EXPO_PUBLIC_BASE_URL ? { baseUrl: process.env.EXPO_PUBLIC_BASE_URL } : {}) },
});
