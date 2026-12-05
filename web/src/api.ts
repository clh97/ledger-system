/**
 * API client for the Personal Ledger backend.
 * Handles all HTTP requests to the Express API.
 */

const API_BASE = 'http://localhost:3000';

interface ApiResponse<T> {
    data?: T;
    error?: {
        code: string;
        message: string;
        timestamp: string;
    };
    pagination?: {
        total: number;
        page: number;
        limit: number;
    };
}

/**
 * Generic fetch wrapper with error handling.
 */
async function request<T>(
    method: string,
    endpoint: string,
    body?: unknown,
    query?: Record<string, string | number | boolean | undefined>
): Promise<T> {
    let url = `${API_BASE}${endpoint}`;

    // Add query parameters
    if (query) {
        const params = new URLSearchParams();
        Object.entries(query).forEach(([key, value]) => {
            if (value !== undefined && value !== null) {
                params.append(key, String(value));
            }
        });
        const queryStr = params.toString();
        if (queryStr) url += `?${queryStr}`;
    }

    const options: RequestInit = {
        method,
        headers: {
            'Content-Type': 'application/json',
        },
    };

    if (body) {
        options.body = JSON.stringify(body);
    }

    try {
        const response = await fetch(url, options);

        if (!response.ok) {
            const error = (await response.json()) as ApiResponse<unknown>;
            throw new Error(
                error.error?.message || `HTTP ${response.status}: ${response.statusText}`
            );
        }

        if (response.status === 204) {
            return undefined as T;
        }

        const json = (await response.json()) as ApiResponse<T>;
        return json.data as T;
    } catch (error) {
        console.error(`API Error: ${method} ${endpoint}`, error);
        throw error;
    }
}

/**
 * Account API operations.
 */
export const accountsApi = {
    list: () => request<unknown[]>('GET', '/accounts'),

    get: (id: string) => request<unknown>('GET', `/accounts/${id}`),

    create: (data: unknown) => request<unknown>('POST', '/accounts', data),

    update: (id: string, data: unknown) => request<unknown>('PATCH', `/accounts/${id}`, data),

    delete: (id: string) => request<unknown>('DELETE', `/accounts/${id}`),

    getBalance: (id: string, at?: string) =>
        request<unknown>('GET', `/accounts/${id}/balance`, undefined, { at }),
};

/**
 * Transaction API operations.
 */
export const transactionsApi = {
    list: (query?: Record<string, unknown>) =>
        request<unknown[]>(
            'GET',
            '/transactions',
            undefined,
            query as Record<string, string | number | boolean | undefined>
        ),

    get: (id: string) => request<unknown>('GET', `/transactions/${id}`),

    create: (data: unknown) => request<unknown>('POST', '/transactions', data),

    update: (id: string, data: unknown) =>
        request<unknown>('PATCH', `/transactions/${id}`, data),

    delete: (id: string) => request<unknown>('DELETE', `/transactions/${id}`),
};

/**
 * Budget API operations.
 */
export const budgetsApi = {
    list: (query?: Record<string, unknown>) =>
        request<unknown[]>(
            'GET',
            '/budgets',
            undefined,
            query as Record<string, string | number | boolean | undefined>
        ),

    getProjection: (accountId: string, days?: number) =>
        request<unknown>(
            'GET',
            '/budgets/projection',
            undefined,
            { accountId, days: days || 90 }
        ),

    getMonthlyCategories: (month: string) =>
        request<unknown>(
            'GET',
            '/budgets/reports/monthly-categories',
            undefined,
            { month }
        ),
};

/**
 * Project API operations.
 */
export const projectsApi = {
    list: () => request<unknown[]>('GET', '/projects'),

    get: (id: string) => request<unknown>('GET', `/projects/${id}`),

    create: (data: unknown) => request<unknown>('POST', '/projects', data),

    update: (id: string, data: unknown) => request<unknown>('PATCH', `/projects/${id}`, data),

    delete: (id: string) => request<unknown>('DELETE', `/projects/${id}`),
};
