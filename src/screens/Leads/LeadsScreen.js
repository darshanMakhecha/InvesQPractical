import React, {useEffect, useState, useCallback} from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
} from 'react-native';
import {useFocusEffect} from '@react-navigation/native';
import {useDispatch, useSelector} from 'react-redux';
import {debounce} from 'lodash';
import LeadItem from '../../components/LeadItem';
import LoadingSpinner from '../../components/LoadingSpinner';
import Button from '../../components/Button';
import {COLORS, SPACING, FONT_SIZES, BORDER_RADIUS} from '../../constants/theme';
import {leadsService} from '../../api/leadsService';
import {
  fetchLeadsStart,
  fetchLeadsSuccess,
  fetchLeadsFailure,
  setSearchQuery,
} from '../../store/slices/leadsSlice';

const LeadsScreen = () => {
  const dispatch = useDispatch();
  const {
    leads,
    loading,
    error,
    searchQuery,
    currentPage,
    hasMore,
  } = useSelector(state => state.leads);

  const [localSearch, setLocalSearch] = useState('');
  const [loadingMore, setLoadingMore] = useState(false);

  const fetchLeads = useCallback(
    async (page = 1, append = false) => {
      if (!append) {
        dispatch(fetchLeadsStart());
        setLoadingMore(false);
      } else {
        setLoadingMore(true);
      }

      try {
        const result = await leadsService.getLeads({
          page,
          search: searchQuery,
        });

        if (result.success) {
          dispatch(
            fetchLeadsSuccess({
              data: result.data,
              pagination: result.pagination,
              append,
            }),
          );
        } else {
          dispatch(fetchLeadsFailure(result.error));
        }
      } catch (error) {
        dispatch(fetchLeadsFailure(error.message || 'Failed to fetch leads'));
      } finally {
        setLoadingMore(false);
      }
    },
    [searchQuery, dispatch],
  );

  useEffect(() => {
    fetchLeads(1, false);
  }, [fetchLeads]);

  useFocusEffect(
    useCallback(() => {
      fetchLeads(1, false);
    }, [fetchLeads]),
  );

  const handleLoadMore = () => {
    if (!loadingMore && hasMore && !loading) {
      fetchLeads(currentPage + 1, true);
    }
  };

  const debouncedSearch = useCallback(
    debounce(text => {
      dispatch(setSearchQuery(text));
    }, 500),
    [dispatch],
  );

  const handleSearchChange = text => {
    setLocalSearch(text);
    debouncedSearch(text);
  };

  const handleClearSearch = () => {
    setLocalSearch('');
    debouncedSearch.cancel();
    dispatch(setSearchQuery(''));
  };

  const renderItem = ({item}) => <LeadItem lead={item} />;

  const renderEmpty = () => {
    if (loading) return null;

    return (
      <View style={styles.emptyContainer}>
        <Text style={styles.emptyText}>
          {searchQuery ? 'No leads found' : 'No leads available'}
        </Text>
        {searchQuery && (
          <TouchableOpacity
            onPress={handleClearSearch}
            style={styles.clearSearchButton}>
            <Text style={styles.clearSearchText}>Clear search</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  };

  const renderFooter = () => {
    if (!loadingMore || !hasMore) return null;

    return (
      <View style={styles.footerLoader}>
        <LoadingSpinner />
        <Text style={styles.footerLoaderText}>Loading more leads...</Text>
      </View>
    );
  };

  const renderContent = () => {
    if (loading && leads.length === 0) {
      return (
        <View style={styles.centerContainer}>
          <LoadingSpinner />
        </View>
      );
    }

    if (error) {
      return (
        <View style={styles.errorContainer}>
          <Text style={styles.errorText}>{error}</Text>
          <Button title="Retry" onPress={() => fetchLeads(1, false)} variant="outline" />
        </View>
      );
    }

    return (
      <FlatList
        data={leads}
        renderItem={renderItem}
        keyExtractor={item => `lead-${item.id}`}
        ListEmptyComponent={renderEmpty}
        ListFooterComponent={renderFooter}
        onEndReached={handleLoadMore}
        onEndReachedThreshold={0.3}
        contentContainerStyle={
          leads.length === 0 ? styles.emptyList : styles.listContent
        }
      />
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.searchContainer}>
        <View style={styles.inputWrapper}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search leads"
            placeholderTextColor={COLORS.placeholder}
            value={localSearch}
            onChangeText={handleSearchChange}
            autoCapitalize="none"
            autoCorrect={false}
          />
          {localSearch.length > 0 && (
            <TouchableOpacity
              onPress={handleClearSearch}
              style={styles.clearButton}>
              <Text style={styles.clearText}>✕</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
      {renderContent()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },
  searchContainer: {
    padding: SPACING.md,
    backgroundColor: COLORS.surface,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: SPACING.sm,
  },
  searchInput: {
    flex: 1,
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.sm,
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
  },
  clearButton: {
    padding: SPACING.xs,
  },
  clearText: {
    fontSize: 18,
    color: COLORS.textSecondary,
    fontWeight: 'bold',
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.lg,
  },
  errorText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.text,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  listContent: {
    paddingVertical: SPACING.sm,
  },
  emptyList: {
    flexGrow: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: SPACING.xl,
  },
  emptyText: {
    fontSize: FONT_SIZES.md,
    color: COLORS.textSecondary,
    textAlign: 'center',
    marginBottom: SPACING.md,
  },
  clearSearchButton: {
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.md,
    backgroundColor: COLORS.primary,
    borderRadius: BORDER_RADIUS.sm,
  },
  clearSearchText: {
    fontSize: FONT_SIZES.sm,
    color: COLORS.surface,
    fontWeight: '600',
  },
  footerLoader: {
    paddingVertical: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerLoaderText: {
    marginTop: SPACING.sm,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
  },
});

export default LeadsScreen;
