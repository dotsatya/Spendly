import { Pressable, ScrollView, Text, View } from 'react-native';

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
            className={`h-9 flex-row items-center justify-center gap-1.5 rounded-full border px-4 ${
              active ? 'border-foreground bg-primary' : 'border-border bg-card active:bg-accent'
            }`}>
            {option.icon ? <Text className="text-sm">{option.icon}</Text> : null}
            <Text
              className={`text-xs font-semibold ${
                active ? 'text-primary-foreground' : 'text-muted-foreground'
              }`}>
              {option.label}
            </Text>
            {option.sublabel ? (
              <Text
                className={`text-[11px] font-medium ${
                  active ? 'text-primary-foreground/75' : 'text-muted-foreground'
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
