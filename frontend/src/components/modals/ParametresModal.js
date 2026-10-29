import React from 'react';
import { Settings, Building2, Globe, Lightbulb, X } from 'lucide-react';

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
 <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
 <div className="flex justify-between items-center mb-6">
 <div className="flex items-center space-x-3">
 <div className="h-10 w-10 bg-slate-500 rounded-lg flex items-center justify-center">
 <Settings className="w-5 h-5 text-white" />
 </div>
 <div>
 <h2 className="text-2xl font-bold text-gray-900 ">
 Paramètres
 </h2>
 <p className="text-sm text-gray-500 ">
 Configuration de l'application
 </p>
 </div>
 </div>
 <button aria-label="Fermer" title="Fermer"
 onClick={onClose}
 className="text-gray-400 hover:text-gray-600 text-2xl"
 ><X size={20} aria-hidden="true" /></button>
 </div>

 <div className="space-y-6">
 {/* Section Thème */}
 <div className="bg-gray-50 rounded-lg p-4">
 <h3 className="text-lg font-medium text-gray-900 mb-3 flex items-center">
 <Lightbulb size={18} className="mr-2" aria-hidden="true" />
 Apparence
 </h3>
 <div className="flex items-center justify-between">
 <span className="text-sm text-gray-700 ">
 Mode {theme === 'dark' ? 'sombre' : 'clair'}
 </span>
 <button
 onClick={toggleTheme}
 className="px-3 py-1 bg-slate-500 text-white rounded-lg hover:bg-slate-900 transition text-sm"
 >
 {theme === 'dark' ? ' Clair' : ' Sombre'}
 </button>
 </div>
 </div>

 {/* Section Langue */}
 <div className="bg-gray-50 rounded-lg p-4">
 <h3 className="text-lg font-medium text-gray-900 mb-3 flex items-center">
 <Globe size={18} className="mr-2" aria-hidden="true" />
 Langue
 </h3>
 <div className="flex items-center justify-between">
 <span className="text-sm text-gray-700 ">
 {language === 'fr' ? 'Français ' : 'English '}
 </span>
 <button
 onClick={handleLanguageChange}
 className="px-3 py-1 bg-slate-500 text-white rounded-lg hover:bg-slate-900 transition text-sm"
 >
 {language === 'fr' ? ' English' : ' Français'}
 </button>
 </div>
 </div>

 {/* Section Application */}
 <div className="bg-gray-50 rounded-lg p-4">
 <h3 className="text-lg font-medium text-gray-900 mb-3 flex items-center">
 <Building2 size={18} className="mr-2" aria-hidden="true" />
 Application
 </h3>
 <div className="space-y-2">
 <div className="flex justify-between text-sm">
 <span className="text-gray-600 ">Utilisateur</span>
 <span className="text-gray-900 ">{user?.nom || 'Utilisateur'}</span>
 </div>
 <div className="flex justify-between text-sm">
 <span className="text-gray-600 ">Rôle</span>
 <span className="text-gray-900 ">{user?.role || 'N/A'}</span>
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
