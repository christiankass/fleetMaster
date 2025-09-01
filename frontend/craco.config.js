// Configuration CRACO optimisée pour la production
const path = require('path');

module.exports = {
  webpack: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
    },
    configure: (webpackConfig, { env, paths }) => {
      // Configuration pour la production
      if (env === 'production') {
        // Optimisations spécifiques à la production
        webpackConfig.optimization = {
          ...webpackConfig.optimization,
          splitChunks: {
            chunks: 'all',
            cacheGroups: {
              default: {
                minChunks: 2,
                priority: -20,
                reuseExistingChunk: true
              },
              vendor: {
                test: /[\\/]node_modules[\\/]/,
                name: 'vendors',
                priority: -10,
                chunks: 'all'
              }
            }
          }
        };

        // Supprimer ResizeObserver pour éviter les erreurs en production
        webpackConfig.plugins.push(
          new (require('webpack')).DefinePlugin({
            'window.ResizeObserver': 'undefined'
          })
        );
      }
      
      // Configuration pour le développement 
      if (env === 'development') {
        // Désactiver les overlays d'erreur ResizeObserver
        webpackConfig.devServer = webpackConfig.devServer || {};
        webpackConfig.devServer.client = webpackConfig.devServer.client || {};
        webpackConfig.devServer.client.overlay = {
          errors: false,
          warnings: false,
          runtimeErrors: false
        };
      }
      
      return webpackConfig;
    },
  },
};
  
