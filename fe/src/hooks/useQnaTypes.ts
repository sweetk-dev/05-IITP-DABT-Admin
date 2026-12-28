import { COMMON_CODE_GROUPS } from '@iitp-dabt/common';
import { getCommonCodesByGroupId } from '../api';
import { useAsyncData } from './useAsyncData';

export function useQnaTypes() {
  const { data, loading, error } = useAsyncData(() => getCommonCodesByGroupId(COMMON_CODE_GROUPS.QNA_TYPE));
  const types = data?.codes ?? [];
  return { types, loading, error, typeName: (id: string) => types.find((code) => code.codeId === id)?.codeNm ?? '' };
}
