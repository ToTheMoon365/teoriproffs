// The way from the page of a drive into the film of one place on it (EP-024).
import type { Notice } from '@teoriproffs/simulator/route';
import { useRouter } from 'expo-router';

import type { Round } from '../route/round';

import { hands } from './hands';

/** Opens the film of one thing to practise. */
export function useWatch(round: Round): (notice: Notice) => void {
  const router = useRouter();
  return (notice) => {
    hands(round, notice);
    router.push('/driving/film');
  };
}
