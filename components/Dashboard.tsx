
import React from 'react';
import { 
  PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer
} from 'recharts';
import ProgressBar from './ProgressBar';
import type { Summary, BudgetVsActualItem, ChartDataItem, Transaction } from '../types';
import { useLanguage } from '../contexts/LanguageContext';
import { useCurrency } from '../contexts/CurrencyContext';

interface DashboardProps {
  summary: Summary;
  budgetVsActual: BudgetVsActualItem[];
  chartData: ChartDataItem[];
  transactions: Transaction[];
  deleteTransaction: (id: string) => void;
  onEditTransaction: (transaction: Transaction) => void;
}

const SummaryCard: React.FC<{ title: string; value: number; budgeted?: number; colorClass: string; budgetedLabel: string }> = ({ title, value, budgeted, colorClass, budgetedLabel }) => {
    const { formatCurrency } = useCurrency();
    return (
        <div className="bg-bg-secondary p-6 rounded-lg shadow-md border border-border-color">
            <h3 className="text-sm font-medium text-text-tertiary uppercase tracking-wider">{title}</h3>
            <p className={`text-3xl font-bold mt-2 ${colorClass}`}>{formatCurrency(value)}</p>
            {budgeted !== undefined && (
                <p className="text-xs text-text-tertiary mt-1">
                    {budgetedLabel}: {formatCurrency(budgeted)}
                </p>
            )}
        </div>
    );
};

const COLORS = ['#3b82f6', '#84cc16', '#f97316', '#8b5cf6', '#ec4899', '#14b8a6', '#f59e0b', '#64748b'];

const Dashboard: React.FC<DashboardProps> = ({ summary, budgetVsActual, chartData, transactions, deleteTransaction, onEditTransaction }) => {
  const { t } = useLanguage();
  const { formatCurrency } = useCurrency();

  // Translate chart data names
  const translatedChartData = chartData.map(item => ({
      ...item,
      name: t(item.name)
  }));
  
  return (
    <div className="space-y-8 animate-fade-in">
      {/* Summary Cards */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <SummaryCard title={t('totalIncome')} value={summary.income} budgeted={summary.budgetedIncome} colorClass="text-green-600 dark:text-green-400" budgetedLabel={t('budgeted')} />
        <SummaryCard title={t('totalExpenses')} value={summary.expenses} budgeted={summary.budgetedExpenses} colorClass="text-red-600 dark:text-red-400" budgetedLabel={t('budgeted')} />
        <SummaryCard title={t('monthBalance')} value={summary.saved} colorClass={summary.saved >= 0 ? "text-accent" : "text-red-600 dark:text-red-400"} budgetedLabel={t('budgeted')} />
      </section>

      {/* Budget vs Actual Table */}
      <section className="bg-bg-secondary p-4 sm:p-6 rounded-lg shadow-md border border-border-color">
        <h2 className="text-xl font-bold mb-4 text-text-primary">{t('budgetVsActual')}</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="border-b border-border-color">
              <tr>
                <th className="p-3 text-sm font-semibold text-text-secondary">{t('category')}</th>
                <th className="p-3 text-sm font-semibold text-text-secondary text-right">{t('budgeted')}</th>
                <th className="p-3 text-sm font-semibold text-text-secondary text-right">{t('real')}</th>
                <th className="p-3 text-sm font-semibold text-text-secondary hidden md:table-cell">{t('fulfillment')}</th>
              </tr>
            </thead>
            <tbody>
              {budgetVsActual.map((item) => (
                <tr key={item.category} className="border-b border-border-color/50 last:border-0 hover:bg-bg-tertiary transition-colors">
                  <td className="p-3 font-medium text-text-primary">{t(item.category)}</td>
                  <td className="p-3 text-right text-text-tertiary">{formatCurrency(item.budgeted)}</td>
                  <td className={`p-3 text-right font-semibold ${item.isIncome ? 'text-green-600' : 'text-text-primary'}`}>{formatCurrency(item.actual)}</td>
                  <td className="p-3 hidden md:table-cell">
                    <div className="flex items-center space-x-3">
                        <ProgressBar percentage={item.fulfillment} isIncome={item.isIncome} />
                        <span className="text-xs text-text-tertiary w-10 text-right">{item.fulfillment.toFixed(0)}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Transactions List */}
          <section className="bg-bg-secondary p-4 sm:p-6 rounded-lg shadow-md border border-border-color h-[430px] flex flex-col">
            <h2 className="text-xl font-bold mb-4 text-text-primary">{t('lastTransactions')}</h2>
            <div className="flex-grow overflow-y-auto pr-1 custom-scrollbar">
                {transactions.length > 0 ? (
                    <div className="space-y-3">
                        {transactions.map((t_item) => (
                            <div key={t_item.id} className="flex items-center justify-between p-3 bg-bg-tertiary rounded-md hover:bg-bg-hover transition-colors relative group">
                                <div className="flex-grow min-w-0 mr-3">
                                    <div className="flex justify-between items-start">
                                        <div className="truncate">
                                            <p className="font-semibold text-text-primary truncate" title={t_item.description}>{t_item.description}</p>
                                            <div className="text-xs text-text-tertiary flex flex-wrap space-x-2 mt-0.5">
                                                <span>{t_item.date}</span>
                                                <span>•</span>
                                                <span>{t(t_item.category)}</span>
                                                {t_item.paymentMethod && (
                                                    <>
                                                        <span>•</span>
                                                        <span className="capitalize">{t(t_item.paymentMethod)}</span>
                                                    </>
                                                )}
                                            </div>
                                        </div>
                                        <div className="text-right whitespace-nowrap pl-2">
                                            <p className={`font-bold ${t_item.type === 'ingreso' ? 'text-green-600' : 'text-red-600'}`}>
                                                {t_item.type === 'ingreso' ? '+' : '-'}{formatCurrency(t_item.amount)}
                                            </p>
                                        </div>
                                    </div>
                                </div>
                                <div className="flex-shrink-0 flex space-x-2 relative z-20">
                                    {/* Edit Button */}
                                    <button 
                                        type="button"
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            onEditTransaction(t_item);
                                        }}
                                        className="w-8 h-8 flex items-center justify-center text-text-tertiary hover:text-blue-600 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-full transition-colors"
                                        title="Editar transacción"
                                    >
                                        <svg className="pointer-events-none" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                                        </svg>
                                    </button>

                                    {/* Delete Button */}
                                    <button 
                                        type="button"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            e.stopPropagation();
                                            deleteTransaction(t_item.id);
                                        }}
                                        className="w-8 h-8 flex items-center justify-center text-text-tertiary hover:text-red-600 hover:bg-red-100 dark:hover:bg-red-900/30 rounded-full transition-colors"
                                        title="Eliminar transacción"
                                    >
                                        <svg className="pointer-events-none" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                            <polyline points="3 6 5 6 21 6"></polyline>
                                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <div className="h-full flex items-center justify-center text-text-tertiary">
                        {t('noTransactions')}
                    </div>
                )}
            </div>
          </section>

          {/* Pie Chart: Distribution */}
          <section className="bg-bg-secondary p-4 sm:p-6 rounded-lg shadow-md border border-border-color h-[430px]">
            <h2 className="text-xl font-bold mb-4 text-text-primary">{t('expenseDistribution')}</h2>
            <div style={{ width: '100%', height: 350 }}>
                {translatedChartData.length > 0 ? (
                    <ResponsiveContainer>
                        <PieChart>
                        <Pie
                            data={translatedChartData}
                            cx="50%"
                            cy="50%"
                            labelLine={false}
                            outerRadius={100}
                            innerRadius={60}
                            fill="#8884d8"
                            dataKey="value"
                            nameKey="name"
                            paddingAngle={2}
                        >
                            {translatedChartData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                            ))}
                        </Pie>
                        <Tooltip
                            contentStyle={{ 
                                backgroundColor: 'rgb(var(--bg-secondary))',
                                borderColor: 'rgb(var(--border-color))',
                                color: 'rgb(var(--text-primary))',
                                borderRadius: '0.5rem',
                                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                            }}
                            formatter={(value: number) => formatCurrency(value)}
                        />
                        <Legend wrapperStyle={{ fontSize: '12px' }} layout="vertical" align="right" verticalAlign="middle" />
                        </PieChart>
                    </ResponsiveContainer>
                ) : (
                    <div className="flex items-center justify-center h-full text-text-tertiary">
                        {t('noData')}
                    </div>
                )}
            </div>
          </section>
      </div>
    </div>
  );
};

export default Dashboard;