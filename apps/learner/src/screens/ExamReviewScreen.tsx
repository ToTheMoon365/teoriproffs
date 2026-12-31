import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import { Fit } from '../design/fit';
import { MessageScreen } from '../design/MessageScreen';
import { examLook } from '../exam/examLook';
import { readReview, type ExamReview } from '../exam/review';
import { ReviewOfExam } from '../exam/stage/ReviewOfExam';
import { useLanguage } from '../i18n/LanguageProvider';
import { groundOf } from '../part/ground';
import { useStore } from '../store/StoreProvider';
import { newActivityId, useStudyActivity } from '../studyTime/StudyClockProvider';

/**
 * S15 The review of a submitted exam (SWR-APP-021, SWR-APP-254, D-184, WP-258).
 * It opens as the corrected answer sheet, and at the questions that the
 * parameter `only` names, as a step of Din plan opens those that it practises
 * (SWR-APP-208).
 */
export function ExamReviewScreen() {
  const { t } = useTranslation();
  const db = useStore();
  const { id, only } = useLocalSearchParams<{ id: string; only?: string }>();
  const [review] = useState(() => (typeof id === 'string' ? readReview(db, id) : undefined));
  if (review === undefined) return <MessageScreen message={t('exam.notFound')} />;
  return (
    <Fit>
      <Review review={review} only={typeof only === 'string' ? only.split(',') : []} />
    </Fit>
  );
}

function Review({ review, only }: { review: ExamReview; only: readonly string[] }) {
  const router = useRouter();
  const { direction } = useLanguage();
  const [activityId] = useState(newActivityId);
  useStudyActivity({ package: review.package, activity: 'review', id: activityId });
  return (
    <View style={[styles.screen, { direction }]} testID="exam-review">
      <ReviewOfExam
        review={review}
        named={review.items.filter((item) => only.includes(item.id))}
        onLeave={() => {
          if (router.canGoBack()) router.back();
          else router.replace({ pathname: '/exam/result', params: { id: review.examId } });
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, ...groundOf(examLook) },
});
