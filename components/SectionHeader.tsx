import { Text, View } from 'react-native';

export default function SectionHeader({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <View className="mb-2.5 flex-row items-center justify-between px-1">
      <Text className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
        {title}
      </Text>
      {right}
    </View>
  );
}
