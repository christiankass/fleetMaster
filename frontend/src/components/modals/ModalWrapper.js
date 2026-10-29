import React from 'react';

const ModalWrapper = ({ isOpen, onClose, title, subtitle, icon, iconBg, children, maxWidth = 'max-w-2xl' }) => {
 if (!isOpen) return null;

 return (
 <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
 <div className={`bg-white rounded-2xl shadow-2xl border-2 border-violet-400 p-8 ${maxWidth} w-full mx-4 max-h-[90vh] overflow-y-auto`}>
 <div className="flex justify-between items-center mb-6">
 <div className="flex items-center space-x-3">
 <div className={`h-10 w-10 ${iconBg || ' bg-slate-500 '} rounded-lg flex items-center justify-center`}>
 <span className="text-white text-lg">{icon}</span>
 </div>
 <div>
 <h2 className="text-lg sm:text-2xl font-bold text-gray-900 ">{title}</h2>
 {subtitle && <p className="text-sm text-gray-500 ">{subtitle}</p>}
 </div>
 </div>
 <button
 onClick={onClose}
 className="text-gray-400 hover:text-gray-600 text-2xl"
 >
 ×
 </button>
 </div>
 {children}
 </div>
 </div>
 );
};

export default ModalWrapper;
