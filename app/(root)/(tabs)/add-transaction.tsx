import { AIActionCard } from '@/components/add-transaction/AIActionCard';
import { CalendarPicker } from '@/components/add-transaction/CalendarPicker';
import { PillGroup } from '@/components/add-transaction/PillGroup';
import { ReceiptScannerModal } from '@/components/add-transaction/ReceiptScannerModal';
import { VoiceRecorderModal } from '@/components/add-transaction/VoiceRecorderModal';
import { FormSheetModal } from '@/components/FormSheetModal';
import { CategoryIconGlyph } from '@/components/CategoryIconGlyph';
import {
  CategoryKey,
  EXPENSE_CATEGORIES,
  getCategoryConfig,
  INCOME_CATEGORIES,
} from '@/constants/categories';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { CONTROL_HEIGHT, RADIUS, SPACE, TABULAR_NUMS, TYPE_SCALE } from '@/constants/designTokens';
import { AI_GRADIENT, AI_GRADIENT_REVERSE } from '@/constants/theme';
import { useCreateTransaction } from '@/hooks/mutation/useTransactionMutations';
import { useAccountsQuery } from '@/hooks/queries/useAccountsQuery';
import { TransactionFormValues, transactionSchema } from '@/lib/schemas/transaction';
import { Account } from '@/lib/services/accounts';
import {
  ExtractedTransaction,
  extractTransactionFromReceipt,
} from '@/lib/services/extractTransaction';
import { InputMethod } from '@/lib/services/transactions';
import { useThemeColors } from '@/lib/theme';
import { getUserFriendlyError } from '@/lib/utils/network';
import { formatPrice } from '@/lib/utils/utils';
import { useUserStore } from '@/store/userStore';
import { useUser } from '@clerk/expo';
import { Feather } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import getSymbol from 'currency-symbol-map';
import { format, isToday, isValid, isYesterday, subDays } from 'date-fns';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowDownRight,
  ArrowUpRight,
  Calendar,
  ChevronDown,
  FileText,
  RotateCcw,
  Search,
  Sparkles,
  X,
} from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const TYPE_OPTIONS = [
  { key: 'EXPENSE' as const, label: 'Expense' },
  { key: 'INCOME' as const, label: 'Income' },
];

const DEFAULT_VALUES = (accounts: Account[]): TransactionFormValues => {
  const defaultAccount = accounts.find((a) => a.is_default) ?? accounts[0];
  return {
    type: 'EXPENSE',
    amount: '',
    category: '' as CategoryKey,
    accountId: defaultAccount?.id ?? '',
    description: '',
    date: new Date(),
  };
};

export default function AddTransactionScreen() {
  const colors = useThemeColors();
  const currency = useUserStore((state) => state.currency);
  const currencySymbol = getSymbol(currency) || currency;

  const { user } = useUser();
  const router = useRouter();
  const params = useLocalSearchParams<{ action?: string }>();

  const {
    data: accounts = [],
    isLoading: loadingAccounts,
    isError: accountsError,
    refetch: refetchAccounts,
  } = useAccountsQuery();
  const { mutateAsync: createTransaction, isPending: saving } = useCreateTransaction();

  const [error, setError] = useState('');
  const submittingRef = useRef(false);
  const [amountFocused, setAmountFocused] = useState(false);
  const [noteFocused, setNoteFocused] = useState(false);
  const [datePickerOpen, setDatePickerOpen] = useState(false);
  const [categoryPickerOpen, setCategoryPickerOpen] = useState(false);
  const [categorySearch, setCategorySearch] = useState('');
  const [inputMethod, setInputMethod] = useState<InputMethod>('MANUAL');
  const [voiceTranscript, setVoiceTranscript] = useState<string | null>(null);
  const [scanning, setScanning] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [voiceModalOpen, setVoiceModalOpen] = useState(false);

  const {
    control,
    handleSubmit,
    setValue,
    reset: resetForm,
    formState: { errors },
  } = useForm<TransactionFormValues>({
    resolver: zodResolver(transactionSchema),
    mode: 'onBlur',
    defaultValues: DEFAULT_VALUES([]),
  });

  const type = useWatch({ control, name: 'type' });
  const category = useWatch({ control, name: 'category' });
  const accountId = useWatch({ control, name: 'accountId' });
  const date = useWatch({ control, name: 'date' });

  const categories = type === 'INCOME' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const activeCategoryConfig = category ? getCategoryConfig(category) : undefined;
  const filteredCategories = categorySearch.trim()
    ? categories.filter(
        (c) =>
          c.label.toLowerCase().includes(categorySearch.trim().toLowerCase()) ||
          c.key.toLowerCase().includes(categorySearch.trim().toLowerCase())
      )
    : categories;

  const sanitizeAmount = (raw: string) => {
    const cleaned = raw.replace(/[^0-9.]/g, '');
    const firstDot = cleaned.indexOf('.');
    if (firstDot === -1) return cleaned;
    return cleaned.slice(0, firstDot + 1) + cleaned.slice(firstDot + 1).replace(/\./g, '');
  };

  useEffect(() => {
    if (accounts.length > 0) resetForm(DEFAULT_VALUES(accounts));
  }, [accounts, resetForm]);

  const handleReset = () => {
    resetForm(DEFAULT_VALUES(accounts));
    setInputMethod('MANUAL');
    setVoiceTranscript(null);
    setDatePickerOpen(false);
    setError('');
  };

  const applyExtraction = (result: ExtractedTransaction) => {
    const categoryList = result.type === 'INCOME' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    const isValidCategory = (key: CategoryKey | null): key is CategoryKey =>
      !!key && categoryList.some((c) => c.key === key);

    if (result.type) setValue('type', result.type);
    if (isValidCategory(result.category)) setValue('category', result.category);
    if (result.amount != null) setValue('amount', String(result.amount));
    if (result.description) setValue('description', result.description);
    if (result.date) {
      const parsedDate = new Date(result.date);
      if (isValid(parsedDate) && parsedDate <= new Date()) {
        setValue('date', parsedDate);
      }
    }

    const missing = [
      result.amount == null && 'amount',
      !isValidCategory(result.category) && 'category',
    ].filter(Boolean);
    if (missing.length > 0) {
      Alert.alert(
        'Review before saving',
        `Couldn't confidently read the ${missing.join(' and ')}. Please fill it in.`
      );
    }
  };

  const actionParam = params.action?.toLowerCase();
  const scannerVisible = scannerOpen || actionParam === 'scan';
  const voiceVisible = voiceModalOpen || actionParam === 'voice' || actionParam === 'talk';

  const closeScanner = () => {
    setScannerOpen(false);
    if (params.action) router.setParams({ action: undefined });
  };

  const closeVoiceModal = () => {
    setVoiceModalOpen(false);
    if (params.action) router.setParams({ action: undefined });
  };

  const handleReceiptCaptured = async (base64: string, mimeType: string) => {
    closeScanner();
    setScanning(true);
    try {
      const extracted = await extractTransactionFromReceipt(base64, mimeType);
      applyExtraction(extracted);
      setVoiceTranscript(null);
      setInputMethod('RECEIPT_SCAN');
    } catch (err) {
      console.error('Receipt scan failed:', err);
      Alert.alert(
        'Error',
        getUserFriendlyError(err, "Couldn't read that receipt. Try again or enter it manually.")
      );
    } finally {
      setScanning(false);
    }
  };

  const handleVoiceExtracted = (result: ExtractedTransaction) => {
    applyExtraction(result);
    setVoiceTranscript(result.transcript);
    setInputMethod('VOICE');
  };

  const onSubmit = async (values: TransactionFormValues) => {
    if (!user || submittingRef.current) return;
    submittingRef.current = true;

    setError('');
    try {
      const parsed = parseFloat(values.amount.replace(/,/g, ''));

      const { error: createError } = await createTransaction({
        user_id: user.id,
        account_id: values.accountId,
        type: values.type,
        amount: parsed,
        category: values.category,
        description: values.description?.trim() || null,
        date: values.date.toISOString(),
        input_method: inputMethod,
        voice_transcript: inputMethod === 'VOICE' ? voiceTranscript : null,
      });

      if (createError) {
        setError(getUserFriendlyError(createError, 'Something went wrong. Please try again.'));
        return;
      }

      handleReset();
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/(root)/(tabs)/transactions');
      }
    } catch (err) {
      setError(getUserFriendlyError(err, 'Something went wrong. Please try again.'));
    } finally {
      submittingRef.current = false;
    }
  };

  const dateLabel = isToday(date)
    ? `Today, ${format(date, 'd MMM')}`
    : isYesterday(date)
      ? `Yesterday, ${format(date, 'd MMM')}`
      : format(date, 'EEE, d MMM yyyy');

  const isAI = inputMethod !== 'MANUAL';

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      {/* ===== Header ===== */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingHorizontal: SPACE.sm,
          paddingTop: SPACE.sm,
          paddingBottom: SPACE.xs,
        }}>
        <View>
          <Text style={TYPE_SCALE.title} className="text-foreground">
            Add Transaction
          </Text>
          <Text style={[TYPE_SCALE.caption, { marginTop: 2 }]} className="text-muted-foreground">
            Log manually, scan a receipt, or speak naturally
          </Text>
        </View>

        {isAI && (
          <Pressable
            onPress={handleReset}
            style={{
              height: CONTROL_HEIGHT.chip,
              borderRadius: RADIUS.full,
              paddingHorizontal: SPACE.xs + SPACE.tight,
              gap: SPACE.tight,
            }}
            className="flex-row items-center border border-border bg-secondary active:opacity-80">
            <Sparkles size={12} color={colors.foreground} />
            <Text style={TYPE_SCALE.caption} className="text-foreground">
              {inputMethod === 'RECEIPT_SCAN' ? 'Scanned' : 'Voice'}
            </Text>
            <RotateCcw size={11} color={colors.foreground} />
          </Pressable>
        )}
      </View>

      <KeyboardAvoidingView behavior="padding" className="flex-1">
        {loadingAccounts ? (
          <View style={{ gap: SPACE.sm, paddingHorizontal: SPACE.sm, paddingTop: SPACE.xs }}>
            <View style={{ flexDirection: 'row', gap: SPACE.xs + SPACE.tight }}>
              <View style={{ height: 72, borderRadius: RADIUS.md }} className="flex-1 bg-muted" />
              <View style={{ height: 72, borderRadius: RADIUS.md }} className="flex-1 bg-muted" />
            </View>
            <View style={{ height: 144, borderRadius: RADIUS.md }} className="bg-muted" />
            <View style={{ height: 112, borderRadius: RADIUS.md }} className="bg-muted" />
          </View>
        ) : accountsError ? (
          <View style={{ paddingHorizontal: SPACE.lg }} className="flex-1 items-center justify-center">
            <View
              style={{ width: CONTROL_HEIGHT.cta, height: CONTROL_HEIGHT.cta, borderRadius: RADIUS.full }}
              className="items-center justify-center bg-destructive/10">
              <Feather name="alert-circle" size={24} color={colors.destructive} />
            </View>
            <Text style={[TYPE_SCALE.title, { marginTop: SPACE.sm }]} className="text-foreground">
              Couldn&apos;t load accounts
            </Text>
            <Text
              style={[TYPE_SCALE.caption, { marginTop: SPACE.tight, fontWeight: '500' }]}
              className="text-center text-muted-foreground">
              Check your connection and try again.
            </Text>
            <Pressable
              onPress={() => refetchAccounts()}
              style={{
                marginTop: SPACE.md,
                height: CONTROL_HEIGHT.compact,
                borderRadius: RADIUS.full,
                paddingHorizontal: SPACE.md,
              }}
              className="items-center justify-center bg-primary active:opacity-90">
              <Text style={[TYPE_SCALE.caption, { fontWeight: '700' }]} className="text-primary-foreground">
                Retry
              </Text>
            </Pressable>
          </View>
        ) : accounts.length === 0 ? (
          <View style={{ paddingHorizontal: SPACE.lg }} className="flex-1 items-center justify-center">
            <View
              style={{ width: CONTROL_HEIGHT.cta, height: CONTROL_HEIGHT.cta, borderRadius: RADIUS.full }}
              className="items-center justify-center bg-secondary">
              <Feather name="credit-card" size={24} color={colors.mutedForeground} />
            </View>
            <Text style={[TYPE_SCALE.title, { marginTop: SPACE.sm }]} className="text-foreground">
              No accounts found
            </Text>
            <Text
              style={[TYPE_SCALE.caption, { marginTop: SPACE.tight, fontWeight: '500' }]}
              className="text-center text-muted-foreground">
              Create or sync an account in Profile before logging a transaction.
            </Text>
            <Pressable
              onPress={() => router.push('/(root)/(tabs)/profile')}
              style={{
                marginTop: SPACE.md,
                height: CONTROL_HEIGHT.compact,
                borderRadius: RADIUS.full,
                paddingHorizontal: SPACE.md,
              }}
              className="items-center justify-center bg-primary active:opacity-90">
              <Text style={[TYPE_SCALE.caption, { fontWeight: '700' }]} className="text-primary-foreground">
                Go to Profile
              </Text>
            </Pressable>
          </View>
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingHorizontal: SPACE.sm,
              paddingTop: SPACE.tight,
              paddingBottom: SPACE.lg,
            }}>
            {/* ===== AI Capture Shortcuts ===== */}
            <View style={{ marginBottom: SPACE.sm, flexDirection: 'row', gap: SPACE.xs + SPACE.tight }}>
              <AIActionCard
                icon="camera"
                title="Scan Bills"
                subtitle="Upload Receipt"
                colors={AI_GRADIENT}
                onPress={() => setScannerOpen(true)}
              />
              <AIActionCard
                icon="mic"
                title="Voice Log"
                subtitle="Just say it"
                colors={AI_GRADIENT_REVERSE}
                onPress={() => setVoiceModalOpen(true)}
              />
            </View>

            {/* ===== Voice Transcript Banner ===== */}
            {voiceTranscript ? (
              <View className="mb-4 flex-row items-start gap-2.5 rounded-2xl border border-border bg-secondary/70 px-4 py-3">
                <Sparkles size={15} color={colors.foreground} style={{ marginTop: 2 }} />
                <View className="flex-1">
                  <Text className="text-[11px] font-bold uppercase tracking-wider text-foreground">
                    Voice transcript
                  </Text>
                  <Text className="mt-0.5 text-xs italic leading-5 text-foreground">
                    &ldquo;{voiceTranscript}&rdquo;
                  </Text>
                </View>
                <Pressable onPress={() => setVoiceTranscript(null)} hitSlop={8}>
                  <X size={14} color={colors.mutedForeground} />
                </Pressable>
              </View>
            ) : null}

            {/* ===== Type + Hero Amount Card ===== */}
            <GlassSurface tier="elevated" radius={RADIUS.md} style={{ marginBottom: SPACE.sm }}>
              <View style={{ padding: SPACE.sm }}>
              {/* Segmented Type Toggle */}
              <View
                style={{
                  marginBottom: SPACE.sm,
                  borderRadius: RADIUS.md,
                  padding: SPACE.tight,
                  flexDirection: 'row',
                }}
                className="bg-secondary">
                {TYPE_OPTIONS.map((t) => {
                  const active = type === t.key;
                  const isExpense = t.key === 'EXPENSE';
                  return (
                    <Pressable
                      key={t.key}
                      onPress={() => {
                        setValue('type', t.key);
                        setValue('category', '' as CategoryKey);
                      }}
                      style={{
                        flex: 1,
                        height: CONTROL_HEIGHT.segment,
                        borderRadius: RADIUS.md - SPACE.tight,
                        flexDirection: 'row',
                        alignItems: 'center',
                        justifyContent: 'center',
                        gap: SPACE.tight,
                      }}
                      className={active ? 'bg-primary' : ''}>
                      {isExpense ? (
                        <ArrowDownRight
                          size={15}
                          color={active ? '#F87171' : colors.mutedForeground}
                        />
                      ) : (
                        <ArrowUpRight
                          size={15}
                          color={active ? '#4ADE80' : colors.mutedForeground}
                        />
                      )}
                      <Text
                        style={TYPE_SCALE.caption}
                        className={active ? 'text-primary-foreground' : 'text-muted-foreground'}>
                        {t.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Hero Amount Input */}
              <Text
                style={[TYPE_SCALE.caption, { textTransform: 'uppercase', letterSpacing: 1.2 }]}
                className="text-muted-foreground">
                Amount
              </Text>
              <View
                style={{
                  marginTop: SPACE.xs,
                  height: CONTROL_HEIGHT.cta,
                  borderRadius: RADIUS.md,
                  paddingHorizontal: SPACE.sm,
                }}
                className={`flex-row items-center border bg-muted/40 ${
                  errors.amount
                    ? 'border-destructive'
                    : amountFocused
                      ? 'border-foreground'
                      : 'border-input'
                }`}>
                <Text
                  style={[TYPE_SCALE.title, { marginRight: SPACE.xs }]}
                  className={
                    type === 'INCOME'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-red-500 dark:text-red-400'
                  }>
                  {currencySymbol}
                </Text>
                <Controller
                  control={control}
                  name="amount"
                  render={({ field: { value, onChange, onBlur } }) => (
                    <TextInput
                      value={value}
                      onChangeText={(v) => {
                        setError('');
                        onChange(sanitizeAmount(v));
                      }}
                      onFocus={() => setAmountFocused(true)}
                      onBlur={() => {
                        setAmountFocused(false);
                        onBlur();
                      }}
                      placeholder="0.00"
                      placeholderTextColor={colors.mutedForeground}
                      keyboardType="decimal-pad"
                      style={[TYPE_SCALE.title, TABULAR_NUMS, { flex: 1, paddingVertical: 0 }]}
                      className="text-foreground"
                    />
                  )}
                />
              </View>
              {errors.amount ? (
                <Text style={[TYPE_SCALE.caption, { marginTop: SPACE.tight }]} className="text-destructive">
                  {errors.amount.message}
                </Text>
              ) : null}
              </View>
            </GlassSurface>

            {/* ===== Category Dropdown ===== */}
            <View style={{ marginBottom: SPACE.sm }}>
              <View style={{ marginBottom: SPACE.xs }} className="flex-row items-center justify-between">
                <Text
                  style={[TYPE_SCALE.caption, { textTransform: 'uppercase', letterSpacing: 1.2 }]}
                  className="text-muted-foreground">
                  Category
                </Text>
                <Text style={[TYPE_SCALE.caption, { fontWeight: '500' }]} className="text-muted-foreground">
                  {categories.length} {type === 'INCOME' ? 'income' : 'expense'} types
                </Text>
              </View>

              <Pressable
                onPress={() => setCategoryPickerOpen(true)}
                style={{
                  height: CONTROL_HEIGHT.input,
                  borderRadius: RADIUS.md,
                  paddingHorizontal: SPACE.sm,
                }}
                className={`flex-row items-center justify-between border bg-card active:bg-accent ${
                  errors.category ? 'border-destructive' : 'border-input'
                }`}>
                <View style={{ gap: SPACE.xs + SPACE.tight }} className="flex-row items-center">
                  {activeCategoryConfig && category ? (
                    <>
                      <View
                        style={{ width: CONTROL_HEIGHT.chip, height: CONTROL_HEIGHT.chip }}
                        className="items-center justify-center rounded-full bg-secondary">
                        <CategoryIconGlyph
                          category={category}
                          size={15}
                          color={colors.foreground}
                          strokeWidth={1.9}
                        />
                      </View>
                      <Text style={[TYPE_SCALE.body, { fontWeight: '600' }]} className="text-foreground">
                        {activeCategoryConfig.label}
                      </Text>
                    </>
                  ) : (
                    <>
                      <View
                        style={{ width: CONTROL_HEIGHT.chip, height: CONTROL_HEIGHT.chip }}
                        className="items-center justify-center rounded-full bg-secondary">
                        <Feather name="tag" size={14} color={colors.mutedForeground} />
                      </View>
                      <Text style={TYPE_SCALE.body} className="text-muted-foreground">
                        {type === 'INCOME' ? 'Choose income source' : 'Choose where you spent'}
                      </Text>
                    </>
                  )}
                </View>
                <ChevronDown size={16} color={colors.mutedForeground} />
              </Pressable>
              {errors.category ? (
                <Text style={[TYPE_SCALE.caption, { marginTop: SPACE.tight }]} className="text-destructive">
                  {errors.category.message}
                </Text>
              ) : null}
            </View>

            {/* ===== Account ===== */}
            <View style={{ marginBottom: SPACE.sm }}>
              <Text
                style={[
                  TYPE_SCALE.caption,
                  { marginBottom: SPACE.xs, textTransform: 'uppercase', letterSpacing: 1.2 },
                ]}
                className="text-muted-foreground">
                Account
              </Text>
              <PillGroup
                scrollable
                options={accounts.map((a) => ({
                  key: a.id,
                  label: a.name,
                  sublabel: formatPrice(a.balance, currency),
                }))}
                value={accountId}
                onChange={(key) => setValue('accountId', key)}
              />
              {errors.accountId ? (
                <Text style={[TYPE_SCALE.caption, { marginTop: SPACE.tight }]} className="text-destructive">
                  {errors.accountId.message}
                </Text>
              ) : null}
            </View>

            {/* ===== Date & Description Card ===== */}
            <GlassSurface tier="elevated" radius={RADIUS.md} style={{ marginBottom: SPACE.md }}>
              <View style={{ padding: SPACE.sm, gap: SPACE.sm }}>
              {/* Date Selector */}
              <View>
                <View style={{ marginBottom: SPACE.xs }} className="flex-row items-center justify-between">
                  <Text
                    style={[TYPE_SCALE.caption, { textTransform: 'uppercase', letterSpacing: 1.2 }]}
                    className="text-muted-foreground">
                    Date
                  </Text>
                  <View style={{ flexDirection: 'row', gap: SPACE.xs }}>
                    <Pressable
                      onPress={() => {
                        setValue('date', new Date());
                        setDatePickerOpen(false);
                      }}
                      style={{
                        height: CONTROL_HEIGHT.chip,
                        borderRadius: RADIUS.full,
                        paddingHorizontal: SPACE.xs + SPACE.tight,
                        justifyContent: 'center',
                      }}
                      className={`border ${
                        isToday(date)
                          ? 'border-foreground bg-primary'
                          : 'border-border bg-background'
                      }`}>
                      <Text
                        style={TYPE_SCALE.caption}
                        className={isToday(date) ? 'text-primary-foreground' : 'text-muted-foreground'}>
                        Today
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        setValue('date', subDays(new Date(), 1));
                        setDatePickerOpen(false);
                      }}
                      style={{
                        height: CONTROL_HEIGHT.chip,
                        borderRadius: RADIUS.full,
                        paddingHorizontal: SPACE.xs + SPACE.tight,
                        justifyContent: 'center',
                      }}
                      className={`border ${
                        isYesterday(date)
                          ? 'border-foreground bg-primary'
                          : 'border-border bg-background'
                      }`}>
                      <Text
                        style={TYPE_SCALE.caption}
                        className={isYesterday(date) ? 'text-primary-foreground' : 'text-muted-foreground'}>
                        Yesterday
                      </Text>
                    </Pressable>
                  </View>
                </View>

                <Pressable
                  onPress={() => setDatePickerOpen((v) => !v)}
                  style={{
                    height: CONTROL_HEIGHT.input,
                    borderRadius: RADIUS.md,
                    paddingHorizontal: SPACE.sm,
                  }}
                  className={`flex-row items-center justify-between border bg-muted/40 ${
                    datePickerOpen ? 'border-foreground' : 'border-input'
                  }`}>
                  <View style={{ gap: SPACE.xs }} className="flex-row items-center">
                    <Calendar size={16} color={colors.mutedForeground} />
                    <Text style={TYPE_SCALE.body} className="text-foreground">
                      {dateLabel}
                    </Text>
                  </View>
                  <Feather
                    name={datePickerOpen ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color={colors.mutedForeground}
                  />
                </Pressable>

                {datePickerOpen ? (
                  <View
                    style={{ marginTop: SPACE.xs, borderRadius: RADIUS.md, padding: SPACE.xs }}
                    className="overflow-hidden border border-border bg-background">
                    <CalendarPicker
                      value={date}
                      maximumDate={new Date()}
                      onChange={(selectedDate) => {
                        setValue('date', selectedDate);
                        setDatePickerOpen(false);
                      }}
                    />
                  </View>
                ) : null}
              </View>

              {/* Description / Note */}
              <View>
                <Text
                  style={[
                    TYPE_SCALE.caption,
                    { marginBottom: SPACE.xs, textTransform: 'uppercase', letterSpacing: 1.2 },
                  ]}
                  className="text-muted-foreground">
                  Note (optional)
                </Text>
                <Controller
                  control={control}
                  name="description"
                  render={({ field: { value, onChange, onBlur } }) => (
                    <View
                      style={{
                        height: CONTROL_HEIGHT.input,
                        borderRadius: RADIUS.md,
                        paddingHorizontal: SPACE.sm,
                        gap: SPACE.xs,
                      }}
                      className={`flex-row items-center border bg-muted/40 ${
                        noteFocused ? 'border-foreground' : 'border-input'
                      }`}>
                      <FileText size={16} color={colors.mutedForeground} />
                      <TextInput
                        value={value}
                        onChangeText={onChange}
                        onFocus={() => setNoteFocused(true)}
                        onBlur={() => {
                          setNoteFocused(false);
                          onBlur();
                        }}
                        placeholder="e.g. Swiggy dinner, Uber ride"
                        placeholderTextColor={colors.mutedForeground}
                        style={[TYPE_SCALE.body, { flex: 1, paddingVertical: 0 }]}
                        className="text-foreground"
                      />
                      {value ? (
                        <Pressable
                          onPress={() => onChange('')}
                          hitSlop={8}
                          className="h-5 w-5 items-center justify-center rounded-full bg-muted-foreground/20">
                          <X size={11} color={colors.foreground} />
                        </Pressable>
                      ) : null}
                    </View>
                  )}
                />
              </View>
              </View>
            </GlassSurface>

            {error ? (
              <View
                style={{
                  marginBottom: SPACE.sm,
                  borderRadius: RADIUS.md,
                  paddingHorizontal: SPACE.sm,
                  paddingVertical: SPACE.xs + SPACE.tight,
                  gap: SPACE.xs,
                }}
                className="flex-row items-center border border-destructive/30 bg-destructive/10">
                <Feather name="alert-circle" size={16} color={colors.destructive} />
                <Text style={[TYPE_SCALE.caption, { flex: 1 }]} className="text-destructive">
                  {error}
                </Text>
              </View>
            ) : null}

            {/* ===== Submit CTA ===== */}
            <TouchableOpacity
              onPress={() => {
                void handleSubmit(onSubmit)();
              }}
              disabled={saving}
              activeOpacity={0.85}
              style={{
                height: CONTROL_HEIGHT.cta,
                borderRadius: RADIUS.md,
                gap: SPACE.xs,
              }}
              className={`flex-row items-center justify-center bg-primary shadow-sm ${
                saving ? 'opacity-70' : ''
              }`}>
              {saving ? <ActivityIndicator size="small" color={colors.primaryForeground} /> : null}
              <Text style={[TYPE_SCALE.body, { fontWeight: '700' }]} className="text-primary-foreground">
                {saving ? 'Saving…' : type === 'INCOME' ? 'Save Income' : 'Save Expense'}
              </Text>
            </TouchableOpacity>
          </ScrollView>
        )}
      </KeyboardAvoidingView>

      {scanning && (
        <View className="absolute inset-0 items-center justify-center bg-black/50">
          <View className="items-center rounded-3xl border border-border bg-card px-7 py-6 shadow-lg">
            <ActivityIndicator size="large" color={colors.foreground} />
            <Text className="mt-3 text-sm font-semibold text-foreground">
              Reading your receipt…
            </Text>
            <Text className="mt-1 text-xs text-muted-foreground">
              Extracting amount, category & date
            </Text>
          </View>
        </View>
      )}

      <VoiceRecorderModal
        visible={voiceVisible}
        onClose={closeVoiceModal}
        onExtracted={handleVoiceExtracted}
      />

      <ReceiptScannerModal
        visible={scannerVisible}
        onClose={closeScanner}
        onCaptured={handleReceiptCaptured}
      />

      <FormSheetModal
        visible={categoryPickerOpen}
        title="Select category"
        subtitle={`Choose an ${type === 'INCOME' ? 'income' : 'expense'} category.`}
        onClose={() => {
          setCategorySearch('');
          setCategoryPickerOpen(false);
        }}>
        <View
          style={{
            marginBottom: SPACE.xs + SPACE.tight,
            height: CONTROL_HEIGHT.input,
            borderRadius: RADIUS.md,
            paddingHorizontal: SPACE.sm,
            gap: SPACE.xs,
          }}
          className="flex-row items-center border border-input bg-muted/40">
          <Search size={15} color={colors.mutedForeground} />
          <TextInput
            value={categorySearch}
            onChangeText={setCategorySearch}
            placeholder="Search category…"
            placeholderTextColor={colors.mutedForeground}
            style={[TYPE_SCALE.body, { flex: 1, paddingVertical: 0 }]}
            className="text-foreground"
          />
          {categorySearch.length > 0 ? (
            <Pressable
              onPress={() => setCategorySearch('')}
              hitSlop={8}
              className="h-5 w-5 items-center justify-center rounded-full bg-muted-foreground/20">
              <X size={11} color={colors.foreground} />
            </Pressable>
          ) : null}
        </View>

        <ScrollView
          style={{ maxHeight: 280 }}
          nestedScrollEnabled
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          {filteredCategories.length === 0 ? (
            <View style={{ paddingVertical: SPACE.lg }} className="items-center">
              <Text style={[TYPE_SCALE.body, { fontWeight: '600' }]} className="text-foreground">
                No matching categories
              </Text>
              <Text style={[TYPE_SCALE.caption, { marginTop: SPACE.tight, fontWeight: '500' }]} className="text-muted-foreground">
                Try a different keyword or clear search.
              </Text>
            </View>
          ) : (
            <View className="flex-row flex-wrap justify-between gap-y-2.5 pb-2">
              {filteredCategories.map((c) => {
                const active = c.key === category;
                const tileContent = (
                  <View
                    style={{ paddingHorizontal: SPACE.xs + SPACE.tight, paddingVertical: SPACE.xs + SPACE.tight, gap: SPACE.xs }}
                    className="flex-row items-center">
                    <View
                      style={{ width: CONTROL_HEIGHT.pill, height: CONTROL_HEIGHT.pill }}
                      className={`shrink-0 items-center justify-center rounded-full ${
                        active ? 'bg-foreground' : 'bg-secondary'
                      }`}>
                      <CategoryIconGlyph
                        category={c.key}
                        size={16}
                        color={active ? colors.background : colors.mutedForeground}
                        strokeWidth={1.9}
                      />
                    </View>
                    <Text
                      numberOfLines={1}
                      style={[TYPE_SCALE.caption, { flex: 1 }]}
                      className="text-foreground">
                      {c.label}
                    </Text>
                  </View>
                );

                return (
                  <Pressable
                    key={c.key}
                    onPress={() => {
                      setValue('category', c.key, { shouldValidate: true });
                      setCategorySearch('');
                      setCategoryPickerOpen(false);
                    }}
                    className="w-[48.5%] active:opacity-80">
                    {active ? (
                      <GlassSurface tier="elevated" radius={RADIUS.md}>
                        {tileContent}
                      </GlassSurface>
                    ) : (
                      <View style={{ borderRadius: RADIUS.md }} className="border border-border bg-card">
                        {tileContent}
                      </View>
                    )}
                  </Pressable>
                );
              })}
            </View>
          )}
        </ScrollView>
      </FormSheetModal>
    </SafeAreaView>
  );
}
