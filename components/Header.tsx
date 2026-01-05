
import React from 'react';
import type { Tab } from '../types';
import { useLanguage } from '../contexts/LanguageContext';

interface HeaderProps {
  activeTab: Tab;
  setActiveTab: (tab: Tab) => void;
}

const Header: React.FC<HeaderProps> = ({ activeTab, setActiveTab }) => {
  const { t } = useLanguage();
  const commonClasses = "px-4 py-2 font-semibold rounded-md transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-bg-secondary focus:ring-ring-color whitespace-nowrap";
  const activeClasses = "bg-accent text-accent-foreground shadow";
  const inactiveClasses = "bg-transparent text-text-secondary hover:bg-bg-hover";

  return (
    <div className="border-t border-border-color">
        <nav className="container mx-auto max-w-6xl px-4 flex items-center space-x-2 py-2 overflow-x-auto custom-scrollbar">
        <button
            onClick={() => setActiveTab('dashboard')}
            className={`${commonClasses} ${activeTab === 'dashboard' ? activeClasses : inactiveClasses}`}
            aria-current={activeTab === 'dashboard'}
        >
            {t('dashboard')}
        </button>
        <button
            onClick={() => setActiveTab('budget')}
            className={`${commonClasses} ${activeTab === 'budget' ? activeClasses : inactiveClasses}`}
            aria-current={activeTab === 'budget'}
        >
            {t('budget')}
        </button>
        <button
            onClick={() => setActiveTab('creditCard')}
            className={`${commonClasses} ${activeTab === 'creditCard' ? activeClasses : inactiveClasses}`}
            aria-current={activeTab === 'creditCard'}
        >
            {t('creditCard')}
        </button>
        <button
            onClick={() => setActiveTab('savings')}
            className={`${commonClasses} ${activeTab === 'savings' ? activeClasses : inactiveClasses}`}
            aria-current={activeTab === 'savings'}
        >
            {t('savings')}
        </button>
        <button
            onClick={() => setActiveTab('debts')}
            className={`${commonClasses} ${activeTab === 'debts' ? activeClasses : inactiveClasses}`}
            aria-current={activeTab === 'debts'}
        >
            {t('debts')}
        </button>
        <button
            onClick={() => setActiveTab('patrimony')}
            className={`${commonClasses} ${activeTab === 'patrimony' ? activeClasses : inactiveClasses}`}
            aria-current={activeTab === 'patrimony'}
        >
            {t('patrimony')}
        </button>
        <button
            onClick={() => setActiveTab('consolidated')}
            className={`${commonClasses} ${activeTab === 'consolidated' ? activeClasses : inactiveClasses}`}
            aria-current={activeTab === 'consolidated'}
        >
            {t('consolidated')}
        </button>
        </nav>
    </div>
  );
};

export default Header;
