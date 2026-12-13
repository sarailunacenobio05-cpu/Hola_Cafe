import { useCallback, useEffect, useRef, useState } from 'react';
import { RespuestaPaginada } from '../services';

interface UsePaginatedListOptions<T> {
  fetcher: (page: number) => Promise<RespuestaPaginada<T>>;
  deps: unknown[];
}

export function usePaginatedList<T>({ fetcher, deps }: UsePaginatedListOptions<T>) {
  const [items, setItems] = useState<T[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalElements, setTotalElements] = useState(0);
  const [loading, setLoading] = useState(false);

  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const reload = useCallback(async (targetPage?: number) => {
    const p = targetPage ?? page;
    setLoading(true);
    try {
      const res = await fetcherRef.current(p);
      setItems(res.content);
      setTotalPages(res.totalPages);
      setTotalElements(res.totalElements);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetcherRef
      .current(page)
      .then((res) => {
        if (cancelled) return;
        setItems(res.content);
        setTotalPages(res.totalPages);
        setTotalElements(res.totalElements);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, ...deps]);

  return {
    items,
    page,
    setPage,
    totalPages,
    totalElements,
    loading,
    reload,
  };
}
