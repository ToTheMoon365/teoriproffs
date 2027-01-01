import type { SignState } from '@teoriproffs/core';
import type { StoredRoadSign } from '@teoriproffs/local-store';
import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import { useFit } from '../../design/fit';
import { Pressable } from '../../design/Pressable';
import { textIn } from '../../i18n/contentText';
import { useLanguage } from '../../i18n/LanguageProvider';
import { SignFace } from '../SignPicture';
import { SignCorner, useSignStateWord } from '../SignState';

import type { PosterPlace } from './poster';

interface SignOnPosterProps {
  sign: StoredRoadSign;
  state: SignState;
  place: PosterPlace;
  /** Whether it is on its way between the poster and its post, and its place is empty. */
  gone?: boolean;
  onPress: () => void;
  testID: string;
}

/** A sign on a poster (posterOf), as it looks on the road, with the mark of what the learner knows of it. A sign without an answer has no mark. */
export const SignOnPoster = memo(function SignOnPoster({
  sign,
  state,
  place: { x, y, width, height },
  gone = false,
  onPress,
  testID,
}: SignOnPosterProps) {
  const { language } = useLanguage();
  const fit = useFit();
  const stateWord = useSignStateWord();
  const name = textIn(sign.name, language);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={state === 'new' ? name.text : `${name.text}, ${stateWord(state)}`}
      accessibilityLanguage={name.language}
      hitSlop={5 * fit}
      onPress={onPress}
      style={[styles.sign, { left: x, top: y, width, height }]}
      testID={testID}
    >
      {({ pressed }) => (
        <View style={[pressed && styles.pressed, gone && styles.gone]}>
          <SignFace
            sign={sign}
            width={width}
            height={height}
            corner={0.05 * Math.min(width, height)}
          />
          <SignCorner state={state} size={17} out={5} />
        </View>
      )}
    </Pressable>
  );
});

const styles = StyleSheet.create({
  sign: { position: 'absolute' },
  pressed: { transform: [{ scale: 0.92 }] },
  gone: { opacity: 0 },
});
