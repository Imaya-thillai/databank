import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Per aws-amplify skill (backend-page-with-login.md):
// - Inline AMPLIFY_BACKEND_URL and AMPLIFY_BACKEND_PUBLISHABLE_KEY at build time.
// - Do NOT pin server.port: `aws amplifygen3 local run` assigns the first free
//   port from 5173 with --strictPort and trusts that origin automatically.
export default defineConfig({
  plugins: [react()],
  define: {
    'import.meta.env.AMPLIFY_BACKEND_URL': JSON.stringify(process.env.AMPLIFY_BACKEND_URL ?? ''),
    'import.meta.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY': JSON.stringify(
      process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? '',
    ),
  },
  build: {
    target: 'es2022',
  },
});
