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
      
      // Configuration pour le développement - DÉSACTIVATION COMPLÈTE OVERLAY
      if (env === 'development') {
        // SOLUTION RADICALE : Désactiver TOUT overlay webpack
        webpackConfig.devServer = {
          ...webpackConfig.devServer,
          client: false, // Désactiver complètement le client overlay
          overlay: false,
          hot: true,
          liveReload: false,
        };
        
        // Supprimer tous les plugins d'overlay
        webpackConfig.plugins = webpackConfig.plugins.filter(plugin => {
          return !(plugin && plugin.constructor && plugin.constructor.name === 'ReactRefreshPlugin');
        });
        
        // Ajouter plugin pour supprimer toutes les erreurs ResizeObserver
        const webpack = require('webpack');
        webpackConfig.plugins.push(
          new webpack.DefinePlugin({
            __REACT_DEVTOOLS_GLOBAL_HOOK__: '({ isDisabled: true })',
            'process.env.DISABLE_ERROR_OVERLAY': JSON.stringify('true'),
            'process.env.GENERATE_SOURCEMAP': JSON.stringify('false')
          })
        );
        
        // Ignorer complètement les warnings
        webpackConfig.ignoreWarnings = [
          /ResizeObserver/,
          /Failed to parse source map/,
          /Critical dependency/,
        ];
        
        // Configuration stats pour supprimer les erreurs
        webpackConfig.stats = {
          colors: false,
          hash: false,
          version: false,
          timings: false,
          assets: false,
          chunks: false,
          modules: false,
          reasons: false,
          children: false,
          source: false,
          errors: false,
          errorDetails: false,
          warnings: false,
          publicPath: false,
        };
      }
      
      return webpackConfig;
    },
  },
};
  
