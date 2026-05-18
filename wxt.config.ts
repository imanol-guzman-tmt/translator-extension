import { defineConfig } from 'wxt';

export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: {
    name: 'Smart Translator',
    description: 'Definiciones instantáneas de palabras y frases',
    permissions: ['storage', 'activeTab'],
    host_permissions: ['<all_urls>'],
    action: { default_popup: 'popup.html' },
    // El SVG del icono de selección debe ser accesible desde páginas de terceros
    web_accessible_resources: [
      {
        resources: ['translator-subject-svgrepo-com.svg'],
        matches: ['<all_urls>'],
      },
    ],
  },
  vite: () => ({
    css: {
      postcss: {
        plugins: [require('tailwindcss'), require('autoprefixer')],
      },
    },
  }),
});
