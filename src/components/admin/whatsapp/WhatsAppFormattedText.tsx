// Breadcrumb: bas_mobile/src/components/admin/whatsapp/WhatsAppFormattedText.tsx

import React from 'react';
import { Linking, Platform, StyleProp, Text, TextStyle } from 'react-native';

interface WhatsAppFormattedTextProps {
  text?: string | null;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  inlinePreview?: boolean;
  highlightQuery?: string;
  linkColor?: string;
  codeBgColor?: string;
  highlightBgColor?: string;
}

const URL_REGEX = /(https?:\/\/[^\s<]+[^<.,:;"')\]\s])/i;

function renderHighlightedSegment(
  segment: string,
  highlightQuery: string | undefined,
  keyPrefix: string,
  highlightBgColor: string
): React.ReactNode {
  const q = highlightQuery?.trim();
  if (!q || !segment) return segment;

  const lowerSeg = segment.toLowerCase();
  const lowerQ = q.toLowerCase();
  if (!lowerSeg.includes(lowerQ)) return segment;

  const parts: React.ReactNode[] = [];
  let cursor = 0;
  let idx = 0;

  while (cursor < segment.length) {
    const found = lowerSeg.indexOf(lowerQ, cursor);
    if (found === -1) {
      parts.push(segment.slice(cursor));
      break;
    }
    if (found > cursor) {
      parts.push(segment.slice(cursor, found));
    }
    parts.push(
      <Text
        key={`${keyPrefix}-hl-${idx++}`}
        style={{ backgroundColor: highlightBgColor, color: '#0f172a', borderRadius: 2 }}
      >
        {segment.slice(found, found + q.length)}
      </Text>
    );
    cursor = found + q.length;
  }

  return parts;
}

function parseInlineFormatting(
  input: string,
  keyPrefix: string,
  opts: {
    highlightQuery?: string;
    linkColor: string;
    codeBgColor: string;
    highlightBgColor: string;
  }
): React.ReactNode[] {
  if (!input) return [];

  const nodes: React.ReactNode[] = [];
  let cursor = 0;
  let tokenIndex = 0;

  while (cursor < input.length) {
    const rest = input.slice(cursor);

    // 1. Monospace `...`
    if (rest.startsWith('`')) {
      const closeIdx = rest.indexOf('`', 1);
      if (closeIdx > 1 && !rest.slice(1, closeIdx).includes('\n')) {
        nodes.push(
          <Text
            key={`${keyPrefix}-code-${tokenIndex++}`}
            style={{
              fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
              backgroundColor: opts.codeBgColor,
            }}
          >
            {' '}
            {renderHighlightedSegment(
              rest.slice(1, closeIdx),
              opts.highlightQuery,
              `${keyPrefix}-cd-${tokenIndex}`,
              opts.highlightBgColor
            )}
            {' '}
          </Text>
        );
        cursor += closeIdx + 1;
        continue;
      }
    }

    // 2. URL
    const urlMatch = rest.match(URL_REGEX);
    if (urlMatch && urlMatch.index === 0) {
      const url = urlMatch[0];
      nodes.push(
        <Text
          key={`${keyPrefix}-url-${tokenIndex++}`}
          style={{ color: opts.linkColor, textDecorationLine: 'underline' }}
          onPress={() => {
            Linking.openURL(url).catch(() => {});
          }}
        >
          {renderHighlightedSegment(
            url,
            opts.highlightQuery,
            `${keyPrefix}-u-${tokenIndex}`,
            opts.highlightBgColor
          )}
        </Text>
      );
      cursor += url.length;
      continue;
    }

    // 3. Double delimiters: **bold**, __italic__, ~~strike~~
    const doubleDelims: Array<{ marker: string; type: 'b' | 'i' | 's' }> = [
      { marker: '**', type: 'b' },
      { marker: '__', type: 'i' },
      { marker: '~~', type: 's' },
    ];
    let matchedDelim = false;
    for (const { marker, type } of doubleDelims) {
      if (rest.startsWith(marker) && rest.length > marker.length * 2 && !/^\s/.test(rest.slice(marker.length))) {
        const closeIdx = rest.indexOf(marker, marker.length);
        if (closeIdx > marker.length && !/\s$/.test(rest.slice(marker.length, closeIdx))) {
          const inner = rest.slice(marker.length, closeIdx);
          if (!inner.includes('\n')) {
            const innerNodes = parseInlineFormatting(inner, `${keyPrefix}-${tokenIndex}`, opts);
            nodes.push(
              <Text
                key={`${keyPrefix}-d-${tokenIndex++}`}
                style={
                  type === 'b'
                    ? { fontWeight: '700' }
                    : type === 'i'
                      ? { fontStyle: 'italic' }
                      : { textDecorationLine: 'line-through' }
                }
              >
                {innerNodes}
              </Text>
            );
            cursor += closeIdx + marker.length;
            matchedDelim = true;
            break;
          }
        }
      }
    }
    if (matchedDelim) continue;

    // 4. Single WhatsApp delimiters: *bold*, _italic_, ~strike~
    const prevChar = cursor > 0 ? input[cursor - 1] : '';
    const isValidBoundaryStart = !prevChar || /[\s([{>"'.,!?]/.test(prevChar);
    const singleDelims: Array<{ marker: string; type: 'b' | 'i' | 's' }> = [
      { marker: '*', type: 'b' },
      { marker: '_', type: 'i' },
      { marker: '~', type: 's' },
    ];

    let matchedSingle = false;
    if (isValidBoundaryStart) {
      for (const { marker, type } of singleDelims) {
        if (rest.startsWith(marker) && rest.length > 2 && !/^\s/.test(rest.slice(1))) {
          const closeIdx = rest.indexOf(marker, 1);
          if (closeIdx > 1) {
            const inner = rest.slice(1, closeIdx);
            const afterClose = rest[closeIdx + 1] || '';
            const isValidBoundaryEnd = !afterClose || /[\s)\]}<"'.,!?:;]/.test(afterClose);
            if (isValidBoundaryEnd && !/\s$/.test(inner) && !inner.includes('\n')) {
              const innerNodes = parseInlineFormatting(inner, `${keyPrefix}-${tokenIndex}`, opts);
              nodes.push(
                <Text
                  key={`${keyPrefix}-s-${tokenIndex++}`}
                  style={
                    type === 'b'
                      ? { fontWeight: '700' }
                      : type === 'i'
                        ? { fontStyle: 'italic' }
                        : { textDecorationLine: 'line-through' }
                  }
                >
                  {innerNodes}
                </Text>
              );
              cursor += closeIdx + 1;
              matchedSingle = true;
              break;
            }
          }
        }
      }
    }
    if (matchedSingle) continue;

    // 5. Consume plain text until next special token
    let nextSpecial = rest.length;
    const markers = ['*', '_', '~', '`', 'http://', 'https://'];
    for (const m of markers) {
      const idx = rest.indexOf(m, 1);
      if (idx > 0 && idx < nextSpecial) nextSpecial = idx;
    }
    const plainChunk = rest.slice(0, nextSpecial);
    nodes.push(
      <React.Fragment key={`${keyPrefix}-t-${tokenIndex++}`}>
        {renderHighlightedSegment(
          plainChunk,
          opts.highlightQuery,
          `${keyPrefix}-hl-${tokenIndex}`,
          opts.highlightBgColor
        )}
      </React.Fragment>
    );
    cursor += nextSpecial;
  }

  return nodes;
}

export const WhatsAppFormattedText: React.FC<WhatsAppFormattedTextProps> = ({
  text,
  style,
  numberOfLines,
  inlinePreview = false,
  highlightQuery,
  linkColor = '#0284c7',
  codeBgColor = 'rgba(0,0,0,0.06)',
  highlightBgColor = '#fde68a',
}) => {
  if (!text) return null;

  const opts = { highlightQuery, linkColor, codeBgColor, highlightBgColor };

  if (inlinePreview) {
    const flat = text.replace(/\s*\n+\s*/g, ' ').trim();
    return (
      <Text style={style} numberOfLines={numberOfLines ?? 1} ellipsizeMode="tail">
        {parseInlineFormatting(flat, 'prev', opts)}
      </Text>
    );
  }

  const lines = text.split('\n');
  return (
    <Text style={style} numberOfLines={numberOfLines}>
      {lines.map((line, idx) => (
        <React.Fragment key={`line-${idx}`}>
          {idx > 0 ? '\n' : null}
          {parseInlineFormatting(line, `l${idx}`, opts)}
        </React.Fragment>
      ))}
    </Text>
  );
};
