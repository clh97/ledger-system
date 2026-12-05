/**
 * Formatting utilities for displaying data.
 */

import {
    ArrowUp,
    ArrowDown,
    ArrowRightLeft,
    Briefcase,
    Backpack,
    Palette,
    TrendingUp,
    ShoppingCart,
    UtensilsCrossed,
    Car,
    Lightbulb,
    Film,
    Heart,
    Home,
    Shield,
    Smartphone,
    Package,
    Building,
    DollarSign,
    CreditCard,
    Wallet,
    PieChart,
    Scroll,
    CheckCircle2,
    PauseCircle,
    Archive,
    type LucideIcon,
} from 'lucide-react'

/**
 * Format cents as currency.
 * @example
 * formatMoney(125000) -> "$1,250.00"
 * formatMoney(50) -> "$0.50"
 */
export function formatMoney(cents: number, currency = 'USD'): string {
    const dollars = cents / 100;
    const formatter = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency,
    });
    return formatter.format(dollars);
}

/**
 * Format date to ISO string for display.
 * @example
 * formatDate(new Date('2024-01-15')) -> "2024-01-15"
 */
export function formatDate(date: Date | string): string {
    if (typeof date === 'string') {
        return new Date(date).toISOString().split('T')[0];
    }
    return date.toISOString().split('T')[0];
}

/**
 * Format full datetime for display.
 * @example
 * formatDateTime(new Date('2024-01-15T14:30:00Z')) -> "2024-01-15 14:30"
 */
export function formatDateTime(date: Date | string): string {
    const d = typeof date === 'string' ? new Date(date) : date;
    return d.toISOString().replace('T', ' ').substring(0, 16);
}

/**
 * Capitalize first letter.
 */
export function capitalize(str: string): string {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Get transaction type icon.
 */
export function getTransactionTypeIcon(type: string): LucideIcon {
    if (type === 'expense') return ArrowUp;
    if (type === 'income') return ArrowDown;
    if (type === 'transfer') return ArrowRightLeft;
    return Package;
}

/**
 * Format transaction type for display (text only).
 */
export function formatTransactionType(type: string): string {
    if (type === 'expense') return 'Expense';
    if (type === 'income') return 'Income';
    if (type === 'transfer') return 'Transfer';
    return type;
}

/**
 * Get category icon.
 */
export function getCategoryIcon(category: string): LucideIcon {
    const categoryIcons: Record<string, LucideIcon> = {
        salary: Briefcase,
        freelance: Palette,
        investment: TrendingUp,
        groceries: ShoppingCart,
        dining: UtensilsCrossed,
        transportation: Car,
        utilities: Lightbulb,
        entertainment: Film,
        healthcare: Heart,
        shopping: Backpack,
        housing: Home,
        insurance: Shield,
        subscriptions: Smartphone,
        transfer: ArrowRightLeft,
        other: Package,
    };
    return categoryIcons[category] || Package;
}

/**
 * Format category for display (text only).
 */
export function formatCategory(category: string): string {
    return capitalize(category);
}

/**
 * Get account type icon.
 */
export function getAccountTypeIcon(type: string): LucideIcon {
    const typeIcons: Record<string, LucideIcon> = {
        checking: Building,
        savings: DollarSign,
        credit: CreditCard,
        wallet: Wallet,
        investment: PieChart,
        loan: Scroll,
    };
    return typeIcons[type] || Building;
}

/**
 * Format account type for display (text only).
 */
export function formatAccountType(type: string): string {
    return capitalize(type);
}

/**
 * Get project status icon.
 */
export function getProjectStatusIcon(status: string): LucideIcon {
    if (status === 'active') return CheckCircle2;
    if (status === 'completed') return CheckCircle2;
    if (status === 'paused') return PauseCircle;
    if (status === 'archived') return Archive;
    return Package;
}

/**
 * Format project status for display (text only).
 */
export function formatProjectStatus(status: string): string {
    return capitalize(status);
}
