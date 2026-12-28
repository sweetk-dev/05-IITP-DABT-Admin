import { useCallback, useEffect, useRef, useState } from 'react';
import type { ApiResponse } from '../types/api';
import { handleApiResponse } from '../utils/apiResponseHandler';

interface AsyncState<T> {
  data?: T;
  loading: boolean;
  error: string;
}

/**
 * 이용자 화면용 조회 훅.
 * 다시 불러오는 동안 이전 목록을 유지하고, 늦게 도착한 이전 응답은 버린다.
 */
export function useAsyncData<T>(fetcher: () => Promise<ApiResponse<T>>, deps: unknown[] = []) {
  const [state, setState] = useState<AsyncState<T>>({ loading: true, error: '' });
  const latest = useRef(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const reload = useCallback(async () => {
    const id = ++latest.current;
    setState((prev) => ({ ...prev, loading: true, error: '' }));
    try {
      const response = await fetcherRef.current();
      if (id !== latest.current) return;
      if (response.success) {
        setState({ data: response.data, loading: false, error: '' });
        return;
      }
      handleApiResponse(response, undefined, (error) => setState({ loading: false, error }));
    } catch {
      if (id === latest.current) setState({ loading: false, error: '불러오지 못했습니다.' });
    }
  }, []);

  useEffect(() => {
    void reload();
    return () => {
      latest.current += 1;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reload, ...deps]);

  return { ...state, reload };
}
