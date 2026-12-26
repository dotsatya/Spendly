import { useAppTheme, useThemeColors } from '@/lib/theme';
import DateTimePicker, { useDefaultStyles } from 'react-native-ui-datepicker';

export function CalendarPicker({
  value,
  onChange,
  maximumDate,
}: {
  value: Date;
  onChange: (date: Date) => void;
  maximumDate?: Date;
}) {
  const { resolvedTheme } = useAppTheme();
  const colors = useThemeColors();
  const defaultStyles = useDefaultStyles(resolvedTheme);

  return (
    <DateTimePicker
      mode="single"
      date={value}
      maxDate={maximumDate}
      onChange={({ date }) => date && onChange(new Date(date as string | number | Date))}
      styles={{
        ...defaultStyles,
        today: {
          borderWidth: 1,
          borderColor: colors.chart2,
          borderRadius: 999,
        },
        selected: {
          backgroundColor: colors.chart2,
          borderRadius: 999,
        },
        selected_label: {
          color: '#FFFFFF',
          fontWeight: '700',
        },
      }}
    />
  );
}
