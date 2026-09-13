/**
 * Date formats section: example chips + example/storage highlights use the
 * ledger-dates purple (`accentPurple`, same as `RelativeDayHint`) —
 * not currency blue, not soft grey.
 */

import React from 'react';
import { StyleSheet, Text } from 'react-native';
import renderer, { act } from 'react-test-renderer';

import { SmsKeywordChipWell, SmsStaticChip } from '../SmsKeywordChips';
import { SmsDateFormatsSection } from '../SmsDateFormatsSection';
import { SettingsDivider } from '@/ui/components/SettingsList';
import {
  SMS_DATE_FORMAT_EXAMPLE_LABEL,
  SMS_DATE_FORMAT_GROUPS,
  SMS_DATE_STORAGE_EXAMPLE,
} from '@/domain/sms/supportedDateFormats';
import { colors } from '@/ui/theme/tokens';

describe('SmsDateFormatsSection purple dates', () => {
  it('renders every example chip in the date (purple) variant', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<SmsDateFormatsSection />);
    });
    const chips = tree!.root.findAllByType(SmsStaticChip);
    const expected = SMS_DATE_FORMAT_GROUPS.reduce(
      (sum, group) => sum + group.examples.length,
      0,
    );
    expect(chips.length).toBe(expected);
    for (const chip of chips) {
      expect(chip.props.variant).toBe('date');
    }
  });

  it('shows all examples in one well with each group sub-header', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<SmsDateFormatsSection />);
    });
    expect(tree!.root.findAllByType(SmsKeywordChipWell)).toHaveLength(1);
    const labels = tree!.root
      .findAllByType(Text)
      .map((n) => n.props.children)
      .filter((c): c is string => typeof c === 'string');
    for (const group of SMS_DATE_FORMAT_GROUPS) {
      expect(labels).toContain(group.title);
    }
  });

  it('highlights the example/storage text in accentPurple', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<SmsDateFormatsSection />);
    });
    for (const label of [
      SMS_DATE_FORMAT_EXAMPLE_LABEL,
      SMS_DATE_STORAGE_EXAMPLE,
    ]) {
      const node = tree!.root
        .findAllByType(Text)
        .find((n) => n.props.children === label)!;
      expect(node).toBeTruthy();
      const flat = StyleSheet.flatten(node.props.style) as {
        color?: string;
      };
      expect(flat.color).toBe(colors.accentPurple);
    }
  });

  it('closes the field with the shared hairline divider', () => {
    let tree: renderer.ReactTestRenderer;
    act(() => {
      tree = renderer.create(<SmsDateFormatsSection />);
    });
    expect(tree!.root.findAllByType(SettingsDivider)).toHaveLength(1);
  });
});
