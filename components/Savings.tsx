
import React, { useState } from 'react';
import ProgressBar from './ProgressBar';
import type { Goal } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useCurrency } from '../contexts/CurrencyContext';

interface SavingsProps {
  totalSaved: number;
  goals: Goal[];
  addGoal: (goal: Omit<Goal, 'id'>) => void;
  deleteGoal: (id: string) => void;
}

const GoalCard: React.FC<{ goal: Goal; onDelete: (id: string) => void }> = ({ goal, onDelete }) => {
    const { formatCurrency } = useCurrency();
    const percentage = goal.targetAmount > 0 ? (goal.currentAmount / goal.targetAmount) * 100 : 0;
    
    return (
        <div className="bg-bg-secondary p-5 rounded-lg shadow-md space-y-3 relative group">
             <button 
                onClick={(e) => {
                    e.stopPropagation();
                    onDelete(goal.id);
                }}
                className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center text-text-tertiary hover:text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-full transition-colors z-10"
                title="Eliminar meta"
                type="button"
            >
                 <svg className="pointer-events-none" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <polyline points="3 6 5 6 21 6"></polyline>
                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                </svg>
            </button>
            <div className="flex justify-between items-baseline pr-8">
                <h3 className="font-bold text-lg text-text-primary">{goal.name}</h3>
                <span className="text-sm font-semibold text-accent">{percentage.toFixed(1)}%</span>
            </div>
            <ProgressBar percentage={percentage} isIncome={true} />
            <div className="flex justify-between items-baseline text-sm text-text-secondary">
                <span>{formatCurrency(goal.currentAmount)}</span>
                <span className="font-semibold">{formatCurrency(goal.targetAmount)}</span>
            </div>
        </div>
    )
}

const Savings: React.FC<SavingsProps> = ({ totalSaved, goals, addGoal, deleteGoal }) => {
  const { t } = useLanguage();
  const { formatCurrency } = useCurrency();
  const [selectedGoalId, setSelectedGoalId] = useState('all');
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [targetAmount, setTargetAmount] = useState('');
  const [currentAmount, setCurrentAmount] = useState('');
  
  const filteredGoals = selectedGoalId === 'all' 
    ? goals 
    : goals.filter(g => g.id === selectedGoalId);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !targetAmount) return;

    addGoal({
        name,
        targetAmount: parseFloat(targetAmount),
        currentAmount: currentAmount ? parseFloat(currentAmount) : 0,
    });
    
    handleCancel();
  };
  
  const handleCancel = () => {
    setName('');
    setTargetAmount('');
    setCurrentAmount('');
    setIsFormOpen(false);
  };
  
  const commonInputClasses = "w-full px-3 py-2 border border-border-color rounded-md shadow-sm focus:outline-none focus:ring-ring-color focus:border-ring-color bg-bg-tertiary text-text-primary placeholder-text-tertiary";

  return (
    <div className="space-y-8">
      <div className="bg-bg-secondary p-6 rounded-lg shadow-lg text-center">
        <h2 className="text-lg font-semibold text-text-secondary">{t('monthBalanceShort')}</h2>
        <p className={`text-4xl font-bold mt-2 ${totalSaved >= 0 ? 'text-accent' : 'text-red-600'}`}>{formatCurrency(totalSaved)}</p>
        <p className="text-text-tertiary mt-1">{t('balanceDesc')}</p>
      </div>

      <div className="space-y-6">
        <div className="flex flex-wrap justify-between items-center gap-4">
            <h2 className="text-2xl font-bold text-text-primary">{t('globalGoals')}</h2>
            <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                    <label htmlFor="goalFilter" className="text-sm font-medium text-text-secondary">{t('viewGoal')}:</label>
                    <select 
                        id="goalFilter" 
                        value={selectedGoalId} 
                        onChange={e => setSelectedGoalId(e.target.value)}
                        className="bg-bg-tertiary border border-border-color rounded-md px-3 py-1 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-ring-color text-text-primary"
                    >
                        <option value="all">{t('allGoals')}</option>
                        {goals.map(goal => <option key={goal.id} value={goal.id}>{goal.name}</option>)}
                    </select>
                </div>
                 {!isFormOpen && (
                    <button
                        onClick={() => setIsFormOpen(true)}
                        className="px-4 py-2 bg-accent text-accent-foreground font-semibold rounded-lg shadow-md hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-ring-color focus:ring-opacity-75 text-sm whitespace-nowrap"
                    >
                        + {t('addGoal')}
                    </button>
                )}
            </div>
        </div>

        {isFormOpen && (
            <div className="p-6 bg-bg-secondary rounded-lg shadow-lg relative">
                <button onClick={handleCancel} className="absolute top-3 right-3 text-text-tertiary hover:text-text-primary text-2xl leading-none">&times;</button>
                <h3 className="text-xl font-bold mb-4 text-text-primary">{t('newGoal')}</h3>
                <form onSubmit={handleFormSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                        <label htmlFor="goal-name" className="block text-sm font-medium text-text-secondary">{t('goalName')}</label>
                        <input type="text" id="goal-name" value={name} onChange={e => setName(e.target.value)} className={commonInputClasses} placeholder="Ej. Viaje a Europa" required />
                    </div>
                    <div>
                        <label htmlFor="goal-target" className="block text-sm font-medium text-text-secondary">{t('targetAmount')}</label>
                        <input type="number" step="1" id="goal-target" value={targetAmount} onChange={e => setTargetAmount(e.target.value)} className={commonInputClasses} placeholder="2500000" required />
                    </div>
                    <div>
                        <label htmlFor="goal-current" className="block text-sm font-medium text-text-secondary">{t('currentAmount')}</label>
                        <input type="number" step="1" id="goal-current" value={currentAmount} onChange={e => setCurrentAmount(e.target.value)} className={commonInputClasses} placeholder="0" />
                    </div>
                    <div className="md:col-span-2 flex justify-end items-end gap-2">
                        <button type="button" onClick={handleCancel} className="px-4 py-2 bg-bg-tertiary text-text-secondary font-semibold rounded-md shadow-sm hover:bg-bg-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring-color">
                            {t('cancel')}
                        </button>
                        <button type="submit" className="px-4 py-2 bg-accent text-accent-foreground font-semibold rounded-md shadow-sm hover:bg-accent-hover focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-ring-color">
                            {t('saveGoal')}
                        </button>
                    </div>
                </form>
            </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredGoals.map(goal => (
                <GoalCard key={goal.id} goal={goal} onDelete={deleteGoal} />
            ))}
        </div>
      </div>
    </div>
  );
};

export default Savings;
