import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Icon } from '@/components/Icon';
import { colors, fonts, fontSizes, radii, sizes, spacing } from '@/theme';

type Option<T> = { value: T; label: string };

type ChipsProps<T> = {
  label: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
};

/** Filtro de elección única en chips deslizables (período, estado). */
export function FilterChips<T extends string>({ label, options, value, onChange }: ChipsProps<T>) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.chips}
      accessibilityRole="radiogroup"
      accessibilityLabel={label}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="radio"
            accessibilityState={{ checked: selected }}
            onPress={() => onChange(option.value)}
            style={[styles.chip, selected && styles.chipSelected]}>
            <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

type SearchProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
};

/** Buscador con lupa y botón para borrar. */
export function SearchField({ value, onChange, placeholder }: SearchProps) {
  return (
    <View style={styles.search}>
      <Icon name="search" color={colors.textMuted} size={20} />
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={colors.textMuted}
        accessibilityLabel={placeholder}
        returnKeyType="search"
        autoCorrect={false}
        style={styles.searchInput}
      />
      {value ? (
        <Pressable accessibilityRole="button" accessibilityLabel="Borrar búsqueda" onPress={() => onChange('')} style={styles.clear}>
          <Icon name="close" color={colors.textSecondary} size={20} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  chips: {
    gap: spacing.sm,
  },
  chip: {
    minHeight: sizes.chip,
    justifyContent: 'center',
    paddingHorizontal: spacing.md + 2,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.round,
  },
  chipSelected: {
    borderColor: colors.cyan,
    backgroundColor: colors.cyan,
  },
  chipText: {
    fontFamily: fonts.bodyMedium,
    fontSize: fontSizes.chip,
    color: colors.label,
  },
  chipTextSelected: {
    fontFamily: fonts.bodySemiBold,
    color: colors.night,
  },
  search: {
    height: sizes.touch,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: radii.control,
    backgroundColor: colors.surfaceRaised,
  },
  searchInput: {
    flex: 1,
    height: '100%',
    fontFamily: fonts.body,
    fontSize: fontSizes.paragraph,
    color: colors.snow,
  },
  clear: {
    width: sizes.touch - spacing.xs,
    height: sizes.touch - spacing.xs,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
