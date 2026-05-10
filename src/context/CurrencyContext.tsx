import React, { createContext, useContext, useState, useEffect } from 'react';

type Currency = 'USD' | 'INR';

interface CurrencyContextType {
  currency: Currency;
  setCurrency: (c: Currency) => void;
  formatPrice: (priceStr: string) => string;
  exchangeRate: number;
}

const CurrencyContext = createContext<CurrencyContextType | undefined>(undefined);

const EXCHANGE_RATE = 83; // 1 USD = 83 INR (Fixed rate for demo)

export const CurrencyProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currency, setCurrency] = useState<Currency>(() => {
    const saved = localStorage.getItem('site_currency');
    return (saved as Currency) || 'USD';
  });

  useEffect(() => {
    localStorage.setItem('site_currency', currency);
  }, [currency]);

  const formatPrice = (priceStr: string): string => {
    // If priceStr is empty or not a string, return a fallback
    if (!priceStr || typeof priceStr !== 'string' || priceStr.trim() === '') return "FREE ACCESS";

    // Extract numerical value from string (e.g., "$99" -> 99)
    const numericValue = parseFloat(priceStr.replace(/[^0-9.]/g, ''));
    
    if (isNaN(numericValue)) return priceStr;

    if (currency === 'INR') {
      const inrValue = numericValue * EXCHANGE_RATE;
      return `₹${inrValue.toLocaleString('en-IN')}`;
    }

    return `$${numericValue.toLocaleString('en-US')}`;
  };

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, formatPrice, exchangeRate: EXCHANGE_RATE }}>
      {children}
    </CurrencyContext.Provider>
  );
};

export const useCurrency = () => {
  const context = useContext(CurrencyContext);
  if (context === undefined) {
    throw new Error('useCurrency must be used within a CurrencyProvider');
  }
  return context;
};
