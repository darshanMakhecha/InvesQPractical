import {createSlice} from '@reduxjs/toolkit';

const initialState = {
  leads: [],
  loading: false,
  error: null,
  searchQuery: '',
  currentPage: 1,
  lastPage: 1,
  total: 0,
  hasMore: true,
  refreshing: false,
};

const leadsSlice = createSlice({
  name: 'leads',
  initialState,
  reducers: {
    fetchLeadsStart: state => {
      state.loading = true;
      state.error = null;
    },
    fetchLeadsSuccess: (state, action) => {
      const {data, pagination, append} = action.payload;
      
      if (append) {
        state.leads = [...state.leads, ...data];
      } else {
        state.leads = data;
      }
      
      state.loading = false;
      state.currentPage = pagination?.current_page || 1;
      state.lastPage = pagination?.last_page || 1;
      state.total = pagination?.total || 0;
      state.hasMore = pagination?.current_page < pagination?.last_page;
      state.error = null;
    },
    fetchLeadsFailure: (state, action) => {
      state.loading = false;
      state.error = action.payload;
    },
    setSearchQuery: (state, action) => {
      state.searchQuery = action.payload;
      state.currentPage = 1;
      state.leads = [];
    },
    setRefreshing: (state, action) => {
      state.refreshing = action.payload;
    },
    resetLeads: state => {
      state.leads = [];
      state.currentPage = 1;
      state.hasMore = true;
      state.searchQuery = '';
      state.error = null;
    },
    clearError: state => {
      state.error = null;
    },
  },
});

export const {
  fetchLeadsStart,
  fetchLeadsSuccess,
  fetchLeadsFailure,
  setSearchQuery,
  setRefreshing,
  resetLeads,
  clearError,
} = leadsSlice.actions;

export default leadsSlice.reducer;
