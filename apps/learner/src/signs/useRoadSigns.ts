// The road signs of the package on the phone, for the pages that show one (EP-024,
// D-240): each by its ID or its code, and the way to it in Vägmärken, which opens
// it in its sheet.
import { publishedRoadSigns, type StoredRoadSign } from '@teoriproffs/local-store';
import { useRouter } from 'expo-router';
import { useMemo } from 'react';

import { useStudyPackage } from '../practice/useStudyPackage';
import { useStore } from '../store/StoreProvider';

export function useRoadSigns() {
  const db = useStore();
  const release = useStudyPackage();
  const router = useRouter();
  const all = useMemo(
    () => (release === undefined ? [] : publishedRoadSigns(db, release.package)),
    [db, release],
  );
  return {
    signById: (wanted: string): StoredRoadSign | undefined => all.find(({ id }) => id === wanted),
    signOf: (code: string): StoredRoadSign | undefined =>
      all.find(({ id }) => id.endsWith(`-sign-${code}`)),
    opens: ({ id, category }: StoredRoadSign) => {
      router.push({ pathname: '/signs/group', params: { id: category, sign: id } });
    },
  };
}
