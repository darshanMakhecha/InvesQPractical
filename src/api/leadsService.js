import apiClient from './apiClient';
import {API_ENDPOINTS} from '../constants/api';

export const leadsService = {
  async getLeads(params = {}) {
    try {
      const {
        page = 1,
        search = '',
        sortBy = 'lead_source_id',
        sortDirection = 'desc',
      } = params;
      
      const queryParams = {
        page,
        per_page: 10,
        sortBy,
        sortDirection,
      };
      
      if (search && search.trim()) {
        queryParams.search = search.trim();
      }
      
      const body = await apiClient.get(API_ENDPOINTS.LEADS, {
        params: queryParams,
      });

      const leadsData = Array.isArray(body?.data)
        ? body.data
        : Array.isArray(body)
          ? body
          : [];
      const pagination =
        body?.pagination || {
          current_page: page,
          last_page: 1,
          per_page: 10,
          total: leadsData.length,
        };

      return {
        success: true,
        data: leadsData,
        pagination,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Failed to fetch leads',
        data: [],
        pagination: null,
      };
    }
  },

  async searchLeads(searchQuery, page = 1) {
    return this.getLeads({
      search: searchQuery,
      page,
    });
  },
};
