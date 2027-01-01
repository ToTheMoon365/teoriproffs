import { useRouter } from 'expo-router';

/** Goes back to where a page came from, or to Home when a deep link opened it alone. */
export function useLeave(): () => void {
  const router = useRouter();
  return () => {
    if (router.canGoBack()) router.back();
    else router.replace('/');
  };
}
