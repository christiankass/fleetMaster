import React, { useState } from 'react';
import UserManagement from '../UserManagement';
import SessionsSection from './SessionsSection';
import { Users, ShieldCheck } from 'lucide-react';
import { useLanguage } from '../../contexts/LanguageContext';

const UsersSection = () => {
  const { t } = useLanguage();
  const [activeTab, setActiveTab] = useState('utilisateurs');

  return (
    <div className="space-y-6">
      <div className="flex border-b border-slate-200">
        <button
          onClick={() => setActiveTab('utilisateurs')}
          className={`flex flex-1 sm:flex-none items-center justify-center whitespace-nowrap px-2 sm:px-4 py-3 font-medium text-sm transition-colors ${
            activeTab === 'utilisateurs'
              ? 'border-b-2 border-slate-800 text-slate-800'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <Users size={16} className="mr-2" />
          <span className="sm:hidden">Utilisateurs</span>
          <span className="hidden sm:inline">{t('users.title') || 'Utilisateurs'}</span>
        </button>
        <button
          onClick={() => setActiveTab('sessions')}
          className={`flex flex-1 sm:flex-none items-center justify-center whitespace-nowrap px-2 sm:px-4 py-3 font-medium text-sm transition-colors ${
            activeTab === 'sessions'
              ? 'border-b-2 border-slate-800 text-slate-800'
              : 'text-slate-500 hover:text-slate-700'
          }`}
        >
          <ShieldCheck size={16} className="mr-2" />
          <span className="sm:hidden">Sessions</span>
          <span className="hidden sm:inline">Sécurité & Sessions</span>
        </button>
      </div>

      <div className="mt-4 sm:mt-6">
        {activeTab === 'utilisateurs' && (
          <div className="sm:bg-white sm:rounded-lg sm:p-6">
            <UserManagement />
          </div>
        )}
        
        {activeTab === 'sessions' && (
          <SessionsSection />
        )}
      </div>
    </div>
  );
};

export default UsersSection;
