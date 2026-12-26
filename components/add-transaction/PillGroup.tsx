import { Pressable, ScrollView, Text, View } from 'react-native';

export type PillOption<T extends string> = {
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
            className={`flex-row items-center gap-1.5 rounded-full border px-3.5 py-2 ${
              active ? 'border-chart-2 bg-chart-2/15' : 'border-border bg-card active:bg-accent'
            }`}>
            {option.icon ? <Text className="text-sm">{option.icon}</Text> : null}
            <Text
              className={`text-xs font-semibold ${active ? 'text-chart-2' : 'text-foreground'}`}>
              {option.label}
            </Text>
            {option.sublabel ? (
              <Text
                className={`text-[11px] font-medium ${
                  active ? 'text-chart-2/80' : 'text-muted-foreground'
                }`}>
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
