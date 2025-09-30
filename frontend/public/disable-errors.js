// Script ultra-robuste pour désactiver toutes les erreurs ResizeObserver
(function() {
  'use strict';
  
  // 1. Remplacer complètement ResizeObserver par une version silencieuse
  if (window.ResizeObserver) {
    const OriginalResizeObserver = window.ResizeObserver;
    window.ResizeObserver = class extends OriginalResizeObserver {
      constructor(callback) {
        super((entries, observer) => {
          try {
            callback(entries, observer);
          } catch (error) {
            // Ignorer silencieusement toutes les erreurs ResizeObserver
            if (!error.message.includes('ResizeObserver')) {
              throw error;
            }
          }
        });
      }
    };
  }
  
  // 2. Capturer et supprimer toutes les erreurs globales
  const originalAddEventListener = window.addEventListener;
  window.addEventListener = function(type, listener, options) {
    if (type === 'error') {
      const wrappedListener = function(event) {
        if (event.error && event.error.message && 
            event.error.message.includes('ResizeObserver')) {
          event.stopPropagation();
          event.stopImmediatePropagation();
          event.preventDefault();
          return false;
        }
        return listener.call(this, event);
      };
      return originalAddEventListener.call(this, type, wrappedListener, options);
    }
    return originalAddEventListener.call(this, type, listener, options);
  };
  
  // 3. Monkey patch console.error pour supprimer ResizeObserver
  const originalError = console.error;
  console.error = function(...args) {
    const message = args[0];
    if (typeof message === 'string' && 
        (message.includes('ResizeObserver') || 
         message.includes('undelivered notifications'))) {
      return; // Ne rien faire
    }
    return originalError.apply(console, args);
  };
  
  // 4. Supprimer les overlays webpack existants
  const removeOverlays = () => {
    const overlays = document.querySelectorAll(
      'iframe[src*="webpack"], ' +
      'div[data-webpack-overlay], ' +
      'div[id*="webpack"], ' +
      'div[style*="z-index: 2147483647"]'
    );
    overlays.forEach(overlay => overlay.remove());
  };
  
  // 5. Observer et supprimer les overlays dès qu'ils apparaissent
  const observer = new MutationObserver(removeOverlays);
  observer.observe(document.body, { childList: true, subtree: true });
  
  // 6. Supprimer les overlays toutes les 100ms
  setInterval(removeOverlays, 100);
  
  // 7. Désactiver les error boundaries React pour ResizeObserver
  if (window.React && window.React.createElement) {
    const originalCreateElement = window.React.createElement;
    window.React.createElement = function(...args) {
      const element = originalCreateElement.apply(this, args);
      if (element && element.type && element.type.componentDidCatch) {
        const originalComponentDidCatch = element.type.componentDidCatch;
        element.type.componentDidCatch = function(error, errorInfo) {
          if (error.message && error.message.includes('ResizeObserver')) {
            return; // Ignorer l'erreur
          }
          return originalComponentDidCatch.call(this, error, errorInfo);
        };
      }
      return element;
    };
  }
  
})();