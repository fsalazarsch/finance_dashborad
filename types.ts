
export type TransactionType = 'ingreso' | 'egreso';
export type PaymentMethod = 'transfer' | 'creditCard' | 'cash' | 'debitCard';

export interface Transaction {
  id: string;
  description: string;
  amount: number;
  date: string; // YYYY-MM-DD
  type: TransactionType;
  category: string;
  goalId?: string;
  debtId?: string;
  paymentMethod?: PaymentMethod;
  installments?: number; // Total de cuotas
  currentInstallment?: number; // Cuota actual (si se genera automáticamente)
  billingPeriod?: string; // YYYY-MM (Manual selection for CC installments)
}

export interface Placement {
  id: string;
  description: string;
  amount: number;
  date: string; // YYYY-MM
}

export interface Budget {
  [category: string]: number;
}

export interface Goal {
  id: string;
  name: string;
  targetAmount: number;
  currentAmount: number;
  profitability?: number; // Annual percentage
  profitabilityUrl?: string; // URL to fetch profitability
}

export interface Debt {
    id: string;
    name: string;
    category: 'auto' | 'educación' | 'familiar' | 'hipoteca' | 'negocio' | 'otros';
    totalAmount: number;
    amountPaid: number;
    status: 'active' | 'paid';
}

export interface Asset {
    id: string;
    name: string;
    amount: number; // Always in local currency (CLP) for totals
    type?: 'manual' | 'stock' | 'vehicle' | 'realEstate';
    symbol?: string;
    quantity?: number;
    unitPrice?: number;
    originalCurrency?: 'CLP' | 'USD' | 'EUR' | 'UF'; // The currency selected by user
    originalAmount?: number; // The amount entered in original currency
}

export type Tab = 'dashboard' | 'savings' | 'debts' | 'consolidated' | 'budget' | 'patrimony' | 'creditCard';

export interface BudgetVsActualItem {
    category: string;
    budgeted: number;
    actual: number;
    fulfillment: number;
    isIncome?: boolean;
}

export interface ChartDataItem {
    name: string;
    value: number;
    [key: string]: any;
}

export interface Summary {
    income: number;
    expenses: number;
    budgetedIncome: number;
    budgetedExpenses: number;
    saved: number;
}
