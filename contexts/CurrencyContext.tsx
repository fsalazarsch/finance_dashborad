
import React, { createContext, useState, useContext, ReactNode } from 'react';

type CurrencyCode = 'CLP' | 'USD' | 'EUR' | 'GBP';

interface CurrencyConfig {
    code: CurrencyCode;
    locale: string;
    symbol: string;
}

const CURRENCIES: Record<CurrencyCode, CurrencyConfig> = {
    CLP: { code: 'CLP', locale: 'es-CL', symbol: '$' },
    USD: { code: 'USD', locale: 'en-US', symbol: '$' },
    EUR: { code: 'EUR', locale: 'es-ES', symbol: '€' },
    GBP: { code: 'GBP', locale: 'en-GB', symbol: '£' },
};

interface CurrencyContextType {
    currency: CurrencyCode;
    setCurrency: (code: CurrencyCode) => void;
    formatCurrency: (value: number) => string;
    currencySymbol: string;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

export const CurrencyProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
    const [currency, setCurrency] = useState<CurrencyCode>('CLP');

    const formatCurrency = (value: number) => {
        if (typeof value !== 'number') return '-';
        const config = CURRENCIES[currency];
        return new Intl.NumberFormat(config.locale, {
            style: 'currency',
            currency: config.code,
            minimumFractionDigits: currency === 'CLP' ? 0 : 2,
            maximumFractionDigits: currency === 'CLP' ? 0 : 2,
        }).format(value);
    };

    return (
        <CurrencyContext.Provider value={{
            currency,
            setCurrency,
            formatCurrency,
            currencySymbol: CURRENCIES[currency].symbol
        }}>
            {children}
        </CurrencyContext.Provider>
    );
};

export const useCurrency = () => {
    const context = useContext(CurrencyContext);
    if (!context) throw new Error('useCurrency must be used within a CurrencyProvider');
    return context;
};
