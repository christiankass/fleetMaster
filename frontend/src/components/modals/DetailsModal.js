import React from 'react';
import ModalWrapper from './ModalWrapper';

const DetailsModal = ({
 isOpen,
 onClose,
 title,
 subtitle,
 icon,
 iconBg,
 data,
 fields,
 onPrint,
 onEdit,
 onDelete
}) => {
 if (!data) return null;

 return (
 <ModalWrapper
 isOpen={isOpen}
 onClose={onClose}
 title={title}
 subtitle={subtitle}
 icon={icon}
 iconBg={iconBg}
 maxWidth="max-w-2xl"
 >
 <div className="space-y-4">
 {/* Champs de détails */}
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 {fields.map((field, index) => (
 <div key={index} className={`${field.fullWidth ? 'md:col-span-2' : ''}`}>
 <label className="block text-sm font-medium text-gray-500 ">{field.label}</label>
 <div className="mt-1 text-gray-900 font-medium">
 {field.render ? field.render(data[field.key], data) : (data[field.key] || '-')}
 </div>
 </div>
 ))}
 </div>

 {/* Actions */}
 <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 ">
 {onPrint && (
 <button onClick={onPrint} className="btn-action btn-vert flex items-center gap-2">
 Imprimer
 </button>
 )}
 {onEdit && (
 <button onClick={onEdit} className="btn-action btn-vert flex items-center gap-2">
 Modifier
 </button>
 )}
 {onDelete && (
 <button onClick={onDelete} className="btn-action btn-rouge flex items-center gap-2">
 Supprimer
 </button>
 )}
 <button onClick={onClose} className="btn-action btn-gris ">
 Fermer
 </button>
 </div>
 </div>
 </ModalWrapper>
 );
};

export default DetailsModal;
