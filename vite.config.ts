import {defineConfig, loadEnv} from 'vite';

export default defineConfig(({mode}) => {
  const env = loadEnv(mode, '.', 'VITE_');
  const coreTarget = env.VITE_ENVAX_CORE_API_TARGET || 'http://127.0.0.1:18000';

  return {
    base: './',
    server: {
      proxy: Object.fromEntries(
        ['/api', '/login', '/logout'].map((path) => [path, {target: coreTarget, changeOrigin: true}]),
      ),
    },
  };
});
