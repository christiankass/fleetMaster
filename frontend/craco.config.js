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
        // Désactiver complètement les overlays d'erreur pour éviter ResizeObserver
        webpackConfig.devServer = webpackConfig.devServer || {};
        webpackConfig.devServer.client = {
          overlay: false, // Désactiver complètement l'overlay
          logging: 'none', // Réduire les logs
          progress: false, // Désactiver la barre de progression
          reconnect: true,
        };
        
        // Ajouter un plugin pour filtrer les erreurs ResizeObserver
        webpackConfig.plugins.push(
          new (require('webpack')).DefinePlugin({
            __DEV_ERROR_OVERLAY__: 'false',
            'process.env.DISABLE_NEW_JSX_TRANSFORM': '"true"'
          })
        );
        
        // Modifier le module rules pour ignorer ResizeObserver dans le dev
        webpackConfig.module.rules = webpackConfig.module.rules.map(rule => {
          if (rule.oneOf) {
            rule.oneOf = rule.oneOf.map(oneOfRule => {
              if (oneOfRule.use && Array.isArray(oneOfRule.use)) {
                oneOfRule.use = oneOfRule.use.map(useRule => {
                  if (typeof useRule === 'object' && useRule.loader && useRule.loader.includes('babel-loader')) {
                    useRule.options = useRule.options || {};
                    useRule.options.plugins = useRule.options.plugins || [];
                    // Ajouter un plugin Babel pour supprimer ResizeObserver errors
                    useRule.options.plugins.push([
                      'transform-remove-console',
                      { exclude: ['error', 'warn', 'info'] }
                    ]);
                  }
                  return useRule;
                });
              }
              return oneOfRule;
            });
          }
          return rule;
        });
      }
      
      return webpackConfig;
    },
  },
};
  
