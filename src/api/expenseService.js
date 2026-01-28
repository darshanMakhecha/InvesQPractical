import apiClient from './apiClient';
import {API_ENDPOINTS} from '../constants/api';

export const expenseService = {
  async submitExpense(expenseData) {
    try {
      // Note: API endpoint not provided in requirements
      // This is a placeholder implementation
      // Replace with actual endpoint when available
      
      const response = await apiClient.post(API_ENDPOINTS.EXPENSE, {
        title: expenseData.title,
        amount: parseFloat(expenseData.amount),
        date: expenseData.date,
        category: expenseData.category || '',
        notes: expenseData.notes || '',
        receipt_image: expenseData.receiptImage || null,
      });
      
      return {
        success: true,
        data: response,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Failed to submit expense',
      };
    }
  },

  async getExpenses(params = {}) {
    try {
      const {
        page = 1,
        perPage = 20,
      } = params;
      
      const queryParams = {
        page,
        per_page: perPage,
      };
      
      const response = await apiClient.get('/api/expenses', {
        params: queryParams,
      });
      
      return {
        success: true,
        data: response.data || [],
        meta: response.meta || {},
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Failed to fetch expenses',
        data: [],
      };
    }
  },
};
