import { useCallback, useEffect, useState } from 'react';
import { loadSpec, type ApiSpec } from '../utils/openApiSpec';

interface SpecState {
  status: 'loading' | 'ready' | 'error';
  spec?: ApiSpec;
  checkedAt?: Date;
}

export function useOpenApiSpec() {
  const [state, setState] = useState<SpecState>({ status: 'loading' });

  const load = useCallback(() => {
    let alive = true;
    setState({ status: 'loading' });
    loadSpec().then(
      (spec) => alive && setState({ status: 'ready', spec, checkedAt: new Date() }),
      () => alive && setState({ status: 'error', checkedAt: new Date() })
    );
    return () => {
      alive = false;
    };
  }, []);

  useEffect(load, [load]);

  return { ...state, retry: load };
}
