import React from 'react';

const ParametresModal = ({
  isOpen,
  onClose,
  theme,
  toggleTheme,
  language,
  changeLanguage,
  user
}) => {
  if (!isOpen) return null;

  const handleLanguageChange = () => {
    const newLanguage = language === 'fr' ? 'en' : 'fr';
    
    // Protection contre ResizeObserver lors du changement de langue
    document.body.style.transition = 'none';
    document.documentElement.style.transition = 'none';
    
    requestAnimationFrame(() => {
      changeLanguage(newLanguage);
      
      setTimeout(() => {
        document.body.style.transition = '';
        document.documentElement.style.transition = '';
      }, 100);
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white dark:bg-gray-800 rounded-lg p-6 max-w-md w-full mx-4">
        <div className="flex justify-between items-center mb-6">
          <div className="flex items-center space-x-3">
            <div className="h-10 w-10 bg-gradient-to-r from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
              <span className="text-white text-lg">🔧</span>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                Paramètres
              </h2>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Configuration de l'application
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 text-2xl"
          >
            ✕
          </button>
        </div>

        <div className="space-y-6">
          {/* Section Thème */}
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3 flex items-center">
              <span className="mr-2">💡</span>
              Apparence
            </h3>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-700 dark:text-gray-300">
                Mode {theme === 'dark' ? 'sombre' : 'clair'}
              </span>
              <button
                onClick={toggleTheme}
                className="px-3 py-1 bg-blue-500 text-white rounded-lg hover:bg-blue-600 transition text-sm"
              >
                {theme === 'dark' ? '💡 Clair' : '🌛 Sombre'}
              </button>
            </div>
          </div>

          {/* Section Langue */}
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3 flex items-center">
              <span className="mr-2">🌐</span>
              Langue
            </h3>
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-700 dark:text-gray-300">
                {language === 'fr' ? 'Français 🇫🇷' : 'English 🇬🇧'}
              </span>
              <button
                onClick={handleLanguageChange}
                className="px-3 py-1 bg-green-500 text-white rounded-lg hover:bg-green-600 transition text-sm"
              >
                {language === 'fr' ? '🇬🇧 English' : '🇫🇷 Français'}
              </button>
            </div>
          </div>

          {/* Section Application */}
          <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4">
            <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-3 flex items-center">
              <span className="mr-2">🏢</span>
              Application
            </h3>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Utilisateur</span>
                <span className="text-gray-900 dark:text-white">{user?.nom || 'Utilisateur'}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-600 dark:text-gray-400">Rôle</span>
                <span className="text-gray-900 dark:text-white">{user?.role || 'N/A'}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-end mt-6">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-500 text-white rounded-lg hover:bg-gray-600 transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
};

export default ParametresModal;
