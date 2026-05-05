
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { componentTagger } from "lovable-tagger";

// https://vitejs.dev/config/
export default defineConfig(({ command, mode }) => {
  const isLovableSandbox = Boolean(process.env.LOVABLE_SANDBOX);

  return {
    server: {
      host: "::",
      port: 8080,
      strictPort: isLovableSandbox,
      hmr: isLovableSandbox
        ? {
            protocol: "wss",
            clientPort: 443,
          }
        : undefined,
    },
    plugins: [
      react(),
      command === 'serve' && componentTagger(),
    ].filter(Boolean),
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
      // Deduplicate React to prevent multiple copies causing invalid hook calls
      dedupe: ["react", "react-dom"],
    },
    build: {
      outDir: 'dist',
      sourcemap: false,
      minify: false,
      cssMinify: false,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules')) {
              if (id.includes('recharts')) return 'recharts';
              if (id.includes('chart.js')) return 'chartjs';
              if (id.includes('lucide-react')) return 'icons';
              if (id.includes('@radix-ui')) return 'radix';
              if (id.includes('@tanstack')) return 'tanstack';
              if (id.includes('react-router-dom')) return 'router';
              return 'vendor';
            }
          },
        },
        treeshake: true,
      },
    },
    optimizeDeps: {
      include: ['@capacitor/core', '@capacitor/app']
    }
  };
});
