import { StyleSheet, Text, TextStyle, View } from 'react-native';
import { direction } from '../lib/text/direction';
import { Block, parseBlocks, parseInline } from '../lib/text/markdown';
import { C } from '../theme';

/** Each block gets its own direction, so Arabic and Bangla/English paragraphs can sit together. */
export function MarkdownView({ source, onLink, scale = 1 }: { source: string; onLink?: (title: string) => void; scale?: number }) {
  return (
    <View style={{ gap: 6 * scale }}>
      {parseBlocks(source).map((b, i) => <BlockView key={i} b={b} onLink={onLink} scale={scale} />)}
    </View>
  );
}

function BlockView({ b, onLink, scale }: { b: Block; onLink?: (t: string) => void; scale: number }) {
  const rtl = b.type !== 'code' && direction(b.text) === 'rtl';
  const size = (b.type === 'heading' ? [22, 19, 17][b.level - 1] : b.type === 'code' ? 13 : 15) * scale;
  const base: TextStyle = {
    color: C.text, fontSize: size, lineHeight: size * 1.55,
    writingDirection: rtl ? 'rtl' : 'ltr', textAlign: rtl ? 'right' : 'left',
    fontWeight: b.type === 'heading' ? '700' : '400',
  };
  if (b.type === 'code') return <Text allowFontScaling={false} style={[base, st.code]}>{b.text}</Text>;
  const marker = b.type === 'bullet' ? '•' : b.type === 'number' ? `${b.n}.` : b.type === 'check' ? (b.done ? '☑' : '☐') : '';
  return (
    <View style={[{ flexDirection: rtl ? 'row-reverse' : 'row', gap: 6 }, b.type === 'quote' && st.quote]}>
      {marker ? <Text allowFontScaling={false} style={[base, { textAlign: 'left' }]}>{marker}</Text> : null}
      <Text allowFontScaling={false} style={[base, { flex: 1 }]}>
        {parseInline(b.text).map((p, i) => (
          <Text key={i} onPress={p.type === 'link' && onLink ? () => onLink(p.text) : undefined}
            style={p.type === 'bold' ? st.bold : p.type === 'italic' ? st.italic : p.type === 'code' ? st.mono : p.type === 'link' ? st.link : p.type === 'tag' ? st.tag : undefined}>
            {p.type === 'tag' ? `#${p.text}` : p.text}
          </Text>
        ))}
      </Text>
    </View>
  );
}

const st = StyleSheet.create({
  code: { fontFamily: 'monospace', backgroundColor: '#f0f0ee', padding: 8, borderRadius: 6 },
  mono: { fontFamily: 'monospace', backgroundColor: '#f0f0ee' },
  quote: { borderLeftWidth: 3, borderLeftColor: C.accent, paddingLeft: 8 },
  bold: { fontWeight: '700' }, italic: { fontStyle: 'italic' },
  link: { color: C.accent, textDecorationLine: 'underline' }, tag: { color: C.accent },
});
