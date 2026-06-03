import { defineConfig } from 'wxt';

// See https://wxt.dev/api/config.html
export default defineConfig({
  modules: ['@wxt-dev/module-react'],
  manifest: ({ browser }) => ({
    permissions: ['storage', 'activeTab'],
    commands: {
      'open-and-pick': {
        suggested_key: {
          default: 'Ctrl+Shift+Y',
        },
        description: 'Open sidebar and start picking',
      },
    },
  }),
});
