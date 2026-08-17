/**
 * Type-to-find: icon toggles the same Search… field as pickers.
 * Used by Settings manage lists and the SMS inbox. Query is ephemeral (not URL).
 * Empty query = full list.
 *
 * Parents must turn off Sortable while `searchOpen` (not only `searching`).
 * Remounting drag lists on the first keystroke is what made Categories /
 * Subcategories feel slow.
 */

import { useCallback, useMemo, useState } from 'react';
import { Keyboard } from 'react-native';

import { filterRowsBySearchQuery } from '@/ui/masters/filterManageListByQuery';

export function useManageListSearch<T>(
  rows: readonly T[],
  getHaystack: (row: T) => string,
): {
  searchOpen: boolean;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  visibleRows: T[];
  searching: boolean;
  toggleSearch: () => void;
  closeSearch: () => void;
} {
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const visibleRows = useMemo(
    () => filterRowsBySearchQuery(rows, searchQuery, getHaystack),
    [rows, searchQuery, getHaystack],
  );

  const searching = searchQuery.trim().length > 0;

  const closeSearch = useCallback(() => {
    Keyboard.dismiss();
    setSearchQuery('');
    setSearchOpen(false);
  }, []);

  const toggleSearch = useCallback(() => {
    setSearchOpen((was) => {
      if (was) {
        Keyboard.dismiss();
        setSearchQuery('');
        return false;
      }
      return true;
    });
  }, []);

  return {
    searchOpen,
    searchQuery,
    setSearchQuery,
    visibleRows,
    searching,
    toggleSearch,
    closeSearch,
  };
}
