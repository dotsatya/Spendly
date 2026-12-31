import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { format, isSameDay, isSameMonth } from 'date-fns';
import { Check, ChevronLeft, ChevronRight } from 'lucide-react-native';
import { CalendarPicker } from '@/components/add-transaction/CalendarPicker';
import { FormSheetModal } from '@/components/FormSheetModal';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { CONTROL_HEIGHT, RADIUS, SPACE, TYPE_SCALE } from '@/constants/designTokens';
import { useThemeColors } from '@/lib/theme';

export const getDefaultMonthPeriod = () => format(new Date(), 'yyyy-MM');

const formatDayKey = (d: Date) => format(d, 'yyyy-MM-dd');

export function parseTimeRangePeriod(period: string) {
  const isDay = period.startsWith('day:');
  const isAllTime = period === 'all';

  let dayDate = new Date();
  if (isDay) {
    const parsed = new Date(`${period.slice(4)}T00:00:00`);
    if (!Number.isNaN(parsed.getTime())) dayDate = parsed;
  }

  let monthDate = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  if (!isDay && !isAllTime) {
    const [y, m] = period.split('-').map(Number);
    if (y && m) monthDate = new Date(y, m - 1, 1);
  }

  return { isDay, isAllTime, dayDate, monthDate };
}

export function getTimeRangeLabel(period: string): string {
  const { isDay, isAllTime, dayDate, monthDate } = parseTimeRangePeriod(period);
  if (isDay) return format(dayDate, 'd MMM yyyy');
  if (isAllTime) return 'All time';
  return isSameMonth(monthDate, new Date())
    ? format(monthDate, 'MMMM')
    : format(monthDate, 'MMMM yyyy');
}

export function matchesTimeRange(dateInput: string | Date, period: string): boolean {
  const d = new Date(dateInput);
  if (Number.isNaN(d.getTime())) return false;
  const { isDay, isAllTime, dayDate, monthDate } = parseTimeRangePeriod(period);
  if (isAllTime) return true;
  if (isDay) return isSameDay(d, dayDate);
  return isSameMonth(d, monthDate);
}

export function TimeRangeModal({
  visible,
  selectedPeriod,
  onSelect,
  onClose,
  subtitle = 'Choose a month, all time, or pick a specific day.',
}: {
  visible: boolean;
  selectedPeriod: string;
  onSelect: (period: string) => void;
  onClose: () => void;
  subtitle?: string;
}) {
  const colors = useThemeColors();
  const { isDay, isAllTime, dayDate } = parseTimeRangePeriod(selectedPeriod);
  const [pickerTab, setPickerTab] = useState<'month' | 'day'>(isDay ? 'day' : 'month');
  const [pickerYear, setPickerYear] = useState<number>(new Date().getFullYear());

  return (
    <FormSheetModal
      visible={visible}
      title="Select time range"
      subtitle={subtitle}
      onClose={onClose}>
      {/* Mode tabs: Month / All time vs Specific day */}
      <View
        style={{
          marginBottom: SPACE.sm,
          borderRadius: RADIUS.md,
          padding: SPACE.tight,
          flexDirection: 'row',
        }}
        className="bg-secondary">
        <Pressable
          onPress={() => setPickerTab('month')}
          style={{
            flex: 1,
            height: CONTROL_HEIGHT.segment,
            borderRadius: RADIUS.md - SPACE.tight,
            alignItems: 'center',
            justifyContent: 'center',
          }}
          className={pickerTab === 'month' ? 'bg-primary' : ''}>
          <Text
            style={TYPE_SCALE.caption}
            className={pickerTab === 'month' ? 'text-primary-foreground' : 'text-muted-foreground'}>
            Month / All time
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setPickerTab('day')}
          style={{
            flex: 1,
            height: CONTROL_HEIGHT.segment,
            borderRadius: RADIUS.md - SPACE.tight,
            alignItems: 'center',
            justifyContent: 'center',
          }}
          className={pickerTab === 'day' ? 'bg-primary' : ''}>
          <Text
            style={TYPE_SCALE.caption}
            className={pickerTab === 'day' ? 'text-primary-foreground' : 'text-muted-foreground'}>
            Specific day
          </Text>
        </Pressable>
      </View>

      {pickerTab === 'month' ? (
        <View className="gap-3 pb-1">
          {/* All time option */}
          <Pressable
            onPress={() => {
              onSelect('all');
              onClose();
            }}
            className={`flex-row items-center justify-between rounded-2xl border px-4 py-3.5 ${
              isAllTime
                ? 'border-foreground/30 bg-primary'
                : 'border-border bg-card active:bg-accent'
            }`}>
            <Text
              className={`text-sm font-semibold ${
                isAllTime ? 'text-primary-foreground' : 'text-foreground'
              }`}>
              All time
            </Text>
            {isAllTime ? (
              <Check size={16} color={colors.primaryForeground} strokeWidth={2.5} />
            ) : null}
          </Pressable>

          {/* Year selector + 12-month grid */}
          <GlassSurface tier="elevated" radius={RADIUS.md}>
            <View className="p-3">
              <View className="mb-3 flex-row items-center justify-between px-1">
                <Pressable
                  onPress={() => setPickerYear((y) => y - 1)}
                  hitSlop={8}
                  className="h-8 w-8 items-center justify-center rounded-full bg-secondary active:opacity-80">
                  <ChevronLeft size={16} color={colors.foreground} />
                </Pressable>
                <Text className="text-sm font-bold text-foreground">{pickerYear}</Text>
                <Pressable
                  onPress={() => setPickerYear((y) => Math.min(y + 1, new Date().getFullYear()))}
                  disabled={pickerYear >= new Date().getFullYear()}
                  hitSlop={8}
                  className={`h-8 w-8 items-center justify-center rounded-full bg-secondary active:opacity-80 ${
                    pickerYear >= new Date().getFullYear() ? 'opacity-35' : ''
                  }`}>
                  <ChevronRight size={16} color={colors.foreground} />
                </Pressable>
              </View>

              <View className="flex-row flex-wrap gap-2">
                {Array.from({ length: 12 }, (_, idx) => {
                  const now = new Date();
                  const isFuture =
                    pickerYear > now.getFullYear() ||
                    (pickerYear === now.getFullYear() && idx > now.getMonth());
                  const key = `${pickerYear}-${String(idx + 1).padStart(2, '0')}`;
                  const active = !isDay && !isAllTime && selectedPeriod === key;
                  const label = format(new Date(pickerYear, idx, 1), 'MMM');

                  return (
                    <Pressable
                      key={key}
                      disabled={isFuture}
                      onPress={() => {
                        onSelect(key);
                        onClose();
                      }}
                      style={{ width: '23%' }}
                      className={`items-center rounded-xl border py-2.5 ${
                        active
                          ? 'border-foreground/30 bg-primary'
                          : 'border-border bg-background active:bg-accent'
                      } ${isFuture ? 'opacity-35' : ''}`}>
                      <Text
                        className={`text-xs font-semibold ${
                          active ? 'text-primary-foreground' : 'text-foreground'
                        }`}>
                        {label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          </GlassSurface>
        </View>
      ) : (
        <GlassSurface tier="elevated" radius={RADIUS.md}>
          <View className="p-2">
            <CalendarPicker
              value={dayDate}
              maximumDate={new Date()}
              onChange={(pickedDate) => {
                onSelect(`day:${formatDayKey(pickedDate)}`);
                onClose();
              }}
            />
          </View>
        </GlassSurface>
      )}
    </FormSheetModal>
  );
}
