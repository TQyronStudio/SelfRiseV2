/**
 * The box of a text field that shares it with something: a magnifier, a count of letters, a
 * cross. The field itself is only as big as its line of text, so a finger on the box's air, on
 * the magnifier or on the count hit nothing at all. Here the whole box starts the writing.
 *
 * A field alone in its box needs none of this: it carries the box's look and padding itself.
 */
import type { ReactNode, RefObject } from 'react';
import {
  Keyboard,
  type LayoutChangeEvent,
  Pressable,
  type StyleProp,
  type TextInput,
  type ViewStyle,
} from 'react-native';

export function FieldBox({
  fieldRef,
  style,
  onLayout,
  children,
}: {
  fieldRef: RefObject<TextInput | null>;
  style?: StyleProp<ViewStyle>;
  onLayout?: (e: LayoutChangeEvent) => void;
  children: ReactNode;
}) {
  const write = () => {
    const field = fieldRef.current;
    // Android's Back puts the keyboard away and leaves the field its focus: asked for the focus
    // it has, the field would do nothing.
    if (field?.isFocused() && !Keyboard.isVisible()) field.blur();
    field?.focus();
  };
  return (
    // Only for the finger: a screen reader and a keyboard go straight to the field.
    <Pressable
      accessible={false}
      focusable={false}
      onPress={write}
      style={style}
      {...(onLayout ? { onLayout } : null)}
    >
      {children}
    </Pressable>
  );
}
