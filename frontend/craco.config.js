// Configuration CRACO pour désactiver complètement l'overlay ResizeObserver
const path = require('path');

module.exports = {
  devServer: {
    client: {
      overlay: false,
    },
  },
  eslint: {
    enable: false,
  },
  webpack: {
    configure: (webpackConfig, { env, paths }) => {
      // Désactiver ESLint complètement
      webpackConfig.plugins = webpackConfig.plugins.filter(
        plugin => plugin.constructor.name !== 'ESLintWebpackPlugin'
      );
      
      // Configuration renforcée pour empêcher l'overlay
      if (env === 'development') {
        // Désactiver complètement l'overlay dans toutes les configurations
        if (webpackConfig.devServer) {
          webpackConfig.devServer.client = {
            ...webpackConfig.devServer.client,
            overlay: false,
          };
        }
        
        // Ajouter une configuration supplémentaire pour webpack-dev-server
        webpackConfig.infrastructureLogging = {
          ...webpackConfig.infrastructureLogging,
          level: 'error',
        };
      }
      
      return webpackConfig;
    },
  },
};
  
