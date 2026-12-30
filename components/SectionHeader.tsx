import { Text, View } from 'react-native';
import { SPACE, TYPE_SCALE } from '@/constants/designTokens';

export default function SectionHeader({ title, right }: { title: string; right?: React.ReactNode }) {
  return (
    <View
      style={{
        marginBottom: SPACE.xs,
        paddingHorizontal: SPACE.tight,
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>
      <Text
        style={[
          TYPE_SCALE.caption,
          { textTransform: 'uppercase', letterSpacing: 1.2 },
        ]}
        className="text-muted-foreground">
        {title}
      </Text>
      {right}
    </View>
  );
}
