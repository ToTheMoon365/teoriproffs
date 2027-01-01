import { Keyboard } from 'react-native';

import { BookBar } from '../book/BookBar';

/** The round button of a step of the way in, where every page has it. It closes the keyboard before it goes back. */
export function StepBack({ label, onPress }: { label?: string | undefined; onPress: () => void }) {
  return (
    <BookBar
      kind="back"
      clear
      scrolled={false}
      {...(label === undefined ? {} : { label })}
      onPress={() => {
        Keyboard.dismiss();
        onPress();
      }}
    />
  );
}
