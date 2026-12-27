import { Text, View } from "react-native";

export default function SectionHeader({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <View className="mb-3 h-8 flex-row items-center justify-between">
      <Text className="text-[17px] font-bold tracking-tight text-foreground">{title}</Text>
      {right}
    </View>
  );
} 