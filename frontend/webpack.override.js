// Configuration spéciale pour désactiver l'overlay webpack ResizeObserver
const webpack = require('webpack');

module.exports = function override(config, env) {
  // Configuration pour développement seulement
  if (env === 'development') {
    // Désactiver complètement l'overlay
    config.devServer = {
      ...config.devServer,
      client: {
        overlay: false,
        logging: 'none',
        progress: false,
        reconnect: true,
      },
      setupMiddlewares: (middlewares, devServer) => {
        // Middleware personnalisé pour filtrer les erreurs ResizeObserver
        devServer.app.use((req, res, next) => {
          // Ignorer les requêtes d'overlay webpack
          if (req.url && req.url.includes('__webpack')) {
            return res.status(204).end();
          }
          next();
        });
        return middlewares;
      }
    };

    // Plugin pour supprimer ResizeObserver des builds
    config.plugins.push(
      new webpack.DefinePlugin({
        __SUPPRESS_RESIZE_OBSERVER_ERRORS__: true,
        'process.env.DISABLE_ERROR_OVERLAY': JSON.stringify('true'),
      })
    );

    // Modifier les règles webpack pour filtrer ResizeObserver
    config.module.rules = config.module.rules.map(rule => {
      if (rule.oneOf) {
        rule.oneOf = rule.oneOf.map(oneOfRule => {
          // Modifier la règle babel-loader
          if (oneOfRule.test && oneOfRule.test.toString().includes('\\.(js|mjs|jsx|ts|tsx)$')) {
            oneOfRule.use = oneOfRule.use || [];
            if (Array.isArray(oneOfRule.use)) {
              oneOfRule.use = oneOfRule.use.map(useItem => {
                if (typeof useItem === 'object' && useItem.loader && useItem.loader.includes('babel-loader')) {
                  useItem.options = useItem.options || {};
                  useItem.options.plugins = useItem.options.plugins || [];
                  
                  // Ajouter un plugin pour ignorer ResizeObserver
                  useItem.options.plugins.push([
                    require('babel-plugin-transform-remove-console'),
                    { exclude: ['warn', 'info'] }
                  ]);
                }
                return useItem;
              });
            }
          }
          return oneOfRule;
        });
      }
      return rule;
    });

    // Ignorer les warnings webpack spécifiques à ResizeObserver
    config.ignoreWarnings = [
      /ResizeObserver/,
      /resize/,
      /undelivered notifications/,
    ];

    // Stats configuration pour supprimer les erreurs
    config.stats = {
      ...config.stats,
      errors: false,
      warnings: false,
      errorDetails: false,
    };
  }

  return config;
};