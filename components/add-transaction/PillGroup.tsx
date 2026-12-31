import { Pressable, ScrollView, Text, View } from 'react-native';
import { CONTROL_HEIGHT, RADIUS, SPACE, TYPE_SCALE } from '@/constants/designTokens';

type PillOption<T extends string> = {
  key: T;
  label: string;
  icon?: string;
  sublabel?: string;
};

export function PillGroup<T extends string>({
  options,
  value,
  onChange,
  scrollable = true,
}: {
  options: PillOption<T>[];
  value: T;
  onChange: (key: T) => void;
  scrollable?: boolean;
}) {
  const pills = (
    <View className={scrollable ? 'flex-row gap-2' : 'flex-row flex-wrap gap-2'}>
      {options.map((option) => {
        const active = value === option.key;
        return (
          <Pressable
            key={option.key}
            onPress={() => onChange(option.key)}
            style={{
              height: CONTROL_HEIGHT.pill,
              borderRadius: RADIUS.full,
              paddingHorizontal: SPACE.sm,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: SPACE.tight,
            }}
            className={`border ${
              active ? 'border-foreground/30 bg-primary' : 'border-border bg-card active:bg-accent'
            }`}>
            {option.icon ? <Text className="text-sm">{option.icon}</Text> : null}
            <Text
              style={TYPE_SCALE.caption}
              className={active ? 'text-primary-foreground' : 'text-muted-foreground'}>
              {option.label}
            </Text>
            {option.sublabel ? (
              <Text
                style={[TYPE_SCALE.caption, { fontWeight: '500' }]}
                className={active ? 'text-primary-foreground/75' : 'text-muted-foreground'}>
                · {option.sublabel}
              </Text>
            ) : null}
          </Pressable>
        );
      })}
    </View>
  );

  if (!scrollable) return pills;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled">
      {pills}
    </ScrollView>
  );
}
