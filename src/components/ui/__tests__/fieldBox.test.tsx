/**
 * A finger in the box of a text field starts the writing, wherever in the box it lands: on the
 * magnifier, on the count of letters, on the air above the line. Only the line of text did.
 */
import { fireEvent, render, screen } from '@testing-library/react-native';
import fs from 'fs';
import path from 'path';
import { createRef } from 'react';
import { Keyboard, Pressable, Text, TextInput } from 'react-native';
import { FieldBox } from '../FieldBox';

jest.unmock('react-native');

describe('the box of a text field', () => {
  // React Native's stand-in fields share one `focus`.
  beforeEach(() => jest.clearAllMocks());

  it('starts the writing from the things beside the field', () => {
    const field = createRef<TextInput>();
    render(
      <FieldBox fieldRef={field}>
        <Text>0/60</Text>
        <TextInput ref={field} />
      </FieldBox>
    );
    const focus = jest.spyOn(field.current!, 'focus');
    fireEvent.press(screen.getByText('0/60'));
    expect(focus).toHaveBeenCalledTimes(1);
  });

  it('brings back the keyboard that Android has put away with Back', () => {
    const field = createRef<TextInput>();
    render(
      <FieldBox fieldRef={field}>
        <Text>0/60</Text>
        <TextInput ref={field} />
      </FieldBox>
    );
    const asked: string[] = [];
    const at = field.current!;
    jest.spyOn(at, 'blur').mockImplementation(() => void asked.push('blur'));
    jest.spyOn(at, 'focus').mockImplementation(() => void asked.push('focus'));
    jest.spyOn(at, 'isFocused').mockReturnValue(true);
    const up = jest.spyOn(Keyboard, 'isVisible').mockReturnValue(false);
    // It still has the focus: asked for it again, it would do nothing.
    fireEvent.press(screen.getByText('0/60'));
    expect(asked).toEqual(['blur', 'focus']);
    asked.length = 0;
    // While somebody types the keyboard must not blink.
    up.mockReturnValue(true);
    fireEvent.press(screen.getByText('0/60'));
    expect(asked).toEqual(['focus']);
    up.mockRestore();
  });

  it('leaves a button in it to itself', () => {
    const field = createRef<TextInput>();
    const clear = jest.fn();
    render(
      <FieldBox fieldRef={field}>
        <TextInput ref={field} />
        <Pressable onPress={clear}>
          <Text>clear</Text>
        </Pressable>
      </FieldBox>
    );
    const focus = jest.spyOn(field.current!, 'focus');
    fireEvent.press(screen.getByText('clear'));
    expect(clear).toHaveBeenCalledTimes(1);
    expect(focus).not.toHaveBeenCalled();
  });

  it('is nothing of its own for a screen reader', () => {
    const field = createRef<TextInput>();
    render(
      <FieldBox fieldRef={field} style={{ height: 50 }}>
        <TextInput ref={field} accessibilityLabel="Search" />
      </FieldBox>
    );
    const box = screen.getByLabelText('Search').parent;
    let at = box;
    while (at && at.props.accessible === undefined) at = at.parent;
    expect(at?.props.accessible).toBe(false);
  });
});

/** Every screen: the text fields that take the rest of a row have something beside them. */
const ROOT = path.resolve(__dirname, '../../../..');
const screens = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => {
    const at = path.join(dir, e.name);
    if (e.isDirectory()) return e.name === '__tests__' ? [] : screens(at);
    return e.name.endsWith('.tsx') ? [at] : [];
  });

/** The text fields of a source that share their box, and whether that box is a FieldBox. */
export function sharedFields(source: string): boolean[] {
  return [...source.matchAll(/<TextInput\s[\s\S]*?\/>/g)]
    .filter(([tag]) =>
      [...tag.matchAll(/styles\.(\w+)/g)].some(([, name]) =>
        new RegExp(`\\n  ${name}: \\{[^}]*\\bflex: 1\\b`).test(source)
      )
    )
    .map(({ index }) => {
      const before = source.slice(0, index);
      return (
        before.lastIndexOf('<FieldBox') > before.lastIndexOf('</FieldBox>')
      );
    });
}

describe('text fields across the app', () => {
  it('knows a field in a plain box from one in a FieldBox', () => {
    const styles =
      '\nconst styles = {\n  name: { flex: 1, padding: 0 },\n  field: { height: 48 },\n};';
    const input = (style: string) => `<TextInput\n style={styles.${style}}\n/>`;
    expect(sharedFields(`<View>${input('name')}</View>${styles}`)).toEqual([
      false,
    ]);
    expect(
      sharedFields(`<FieldBox>${input('name')}</FieldBox>${styles}`)
    ).toEqual([true]);
    expect(
      sharedFields(
        `<FieldBox></FieldBox><View>${input('name')}</View>${styles}`
      )
    ).toEqual([false]);
    expect(sharedFields(`<View>${input('field')}</View>${styles}`)).toEqual([]);
  });

  it('answers a finger in the whole box everywhere', () => {
    const found = ['src', 'app']
      .flatMap(dir => screens(path.join(ROOT, dir)))
      .map(file => ({
        file: path.relative(ROOT, file),
        fields: sharedFields(fs.readFileSync(file, 'utf8')),
      }))
      .filter(({ fields }) => fields.length > 0);
    // The two forms' names and the two searches: if it finds none, it reads nothing.
    expect(found.flatMap(({ fields }) => fields).length).toBeGreaterThanOrEqual(
      4
    );
    expect(
      found
        .filter(({ fields }) => fields.includes(false))
        .map(({ file }) => file)
    ).toEqual([]);
  });
});
