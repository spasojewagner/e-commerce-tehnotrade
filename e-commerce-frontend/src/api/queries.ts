import { keepPreviousData, queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '.';
import type { ProductQuery, User } from './types';

export const productsQuery = (query: ProductQuery) =>
  queryOptions({ queryKey: ['products', query], queryFn: () => api.products(query), placeholderData: keepPreviousData });

export const facetsQuery = (query: Pick<ProductQuery, 'search' | 'category'>) =>
  queryOptions({ queryKey: ['facets', query], queryFn: () => api.facets(query) });

export const productQuery = (sku: string) => queryOptions({ queryKey: ['product', sku], queryFn: () => api.product(sku) });

export const departmentsQuery = queryOptions({ queryKey: ['departments'], queryFn: () => api.departments(), staleTime: Infinity });

export const meQuery = queryOptions({ queryKey: ['me'], queryFn: () => api.me(), staleTime: Infinity });

export const statsQuery = queryOptions({ queryKey: ['orders', 'stats'], queryFn: () => api.stats() });

export function useSession() {
  const client = useQueryClient();
  const { data: user, isPending, error } = useQuery(meQuery);
  return { user: user ?? null, isPending, error, setUser: (next: User | null) => client.setQueryData(meQuery.queryKey, next) };
}

/** Counts per category, for menus and the picture on the home page. */
export function useCategoryCounts() {
  const { data } = useQuery(departmentsQuery);
  return new Map(data?.flatMap((d) => [[d.name, d.count] as const, ...d.categories.map((c) => [c.name, c.count] as const)]));
}
