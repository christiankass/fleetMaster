// Configuration CRACO simplifiée et stable
const path = require('path');

module.exports = {
  webpack: {
    configure: (webpackConfig, { env, paths }) => {
      // Configuration minimale pour éviter les erreurs
      if (env === 'development') {
        // Désactiver uniquement l'overlay sans casser webpack
        if (webpackConfig.devServer) {
          webpackConfig.devServer.client = {
            ...webpackConfig.devServer.client,
            overlay: false
          };
        }
      }
      
      return webpackConfig;
    },
  },
};
  
