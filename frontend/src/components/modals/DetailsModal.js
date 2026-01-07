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
              <label className="block text-sm font-medium text-gray-500 dark:text-gray-400">{field.label}</label>
              <div className="mt-1 text-gray-900 dark:text-white font-medium">
                {field.render ? field.render(data[field.key], data) : (data[field.key] || '-')}
              </div>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="flex justify-end space-x-3 pt-4 border-t border-gray-200 dark:border-gray-700">
          {onPrint && (
            <button onClick={onPrint} className="px-4 py-2 bg-green-500 text-white rounded-lg hover:bg-green-600 flex items-center gap-2">
              🖨️ Imprimer
            </button>
          )}
          {onEdit && (
            <button onClick={onEdit} className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600 flex items-center gap-2">
              ✏️ Modifier
            </button>
          )}
          {onDelete && (
            <button onClick={onDelete} className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 flex items-center gap-2">
              🗑️ Supprimer
            </button>
          )}
          <button onClick={onClose} className="px-4 py-2 border border-gray-300 dark:border-gray-600 text-gray-700 dark:text-gray-300 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700">
            Fermer
          </button>
        </div>
      </div>
    </ModalWrapper>
  );
};

export default DetailsModal;
