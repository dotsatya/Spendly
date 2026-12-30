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
import { RADIUS, SPACE, TYPE_SCALE } from '@/constants/designTokens';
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
import { useEffect, useState } from 'react';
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
      Alert.alert('Error', "Couldn't read that receipt. Try again or enter it manually.");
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
    if (!user) return;

    setError('');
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
      setError('Something went wrong. Please try again.');
      return;
    }

    handleReset();
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(root)/(tabs)/transactions');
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
            className="flex-row items-center gap-1.5 rounded-full border border-border bg-secondary px-3 py-1.5 active:opacity-80">
            <Sparkles size={12} color={colors.foreground} />
            <Text className="text-[11px] font-bold text-foreground">
              {inputMethod === 'RECEIPT_SCAN' ? 'Scanned' : 'Voice'}
            </Text>
            <RotateCcw size={11} color={colors.foreground} />
          </Pressable>
        )}
      </View>

      <KeyboardAvoidingView behavior="padding" className="flex-1">
        {loadingAccounts ? (
          <View className="gap-4 px-5 pt-2">
            <View className="flex-row gap-3">
              <View className="h-[104px] flex-1 rounded-3xl bg-muted" />
              <View className="h-[104px] flex-1 rounded-3xl bg-muted" />
            </View>
            <View className="h-36 rounded-3xl bg-muted" />
            <View className="h-28 rounded-2xl bg-muted" />
          </View>
        ) : accountsError ? (
          <View className="flex-1 items-center justify-center px-10">
            <View className="h-14 w-14 items-center justify-center rounded-full bg-destructive/10">
              <Feather name="alert-circle" size={24} color={colors.destructive} />
            </View>
            <Text className="mt-4 text-base font-bold text-foreground">
              Couldn&apos;t load accounts
            </Text>
            <Text className="mt-1 text-center text-xs leading-5 text-muted-foreground">
              Check your connection and try again.
            </Text>
            <Pressable
              onPress={() => refetchAccounts()}
              className="mt-5 h-11 items-center justify-center rounded-full bg-primary px-6 active:opacity-90">
              <Text className="text-sm font-bold text-primary-foreground">Retry</Text>
            </Pressable>
          </View>
        ) : accounts.length === 0 ? (
          <View className="flex-1 items-center justify-center px-10">
            <View className="h-14 w-14 items-center justify-center rounded-full bg-secondary">
              <Feather name="credit-card" size={24} color={colors.mutedForeground} />
            </View>
            <Text className="mt-4 text-base font-bold text-foreground">No accounts found</Text>
            <Text className="mt-1 text-center text-xs leading-5 text-muted-foreground">
              Create or sync an account in Profile before logging a transaction.
            </Text>
            <Pressable
              onPress={() => router.push('/(root)/(tabs)/profile')}
              className="mt-5 h-11 items-center justify-center rounded-full bg-primary px-6 active:opacity-90">
              <Text className="text-sm font-bold text-primary-foreground">Go to Profile</Text>
            </Pressable>
          </View>
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingHorizontal: 20,
              paddingTop: 4,
              paddingBottom: 28,
            }}>
            {/* ===== AI Capture Shortcuts ===== */}
            <View className="mb-5 flex-row gap-3">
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
              <View className="mb-4 flex-row rounded-2xl bg-secondary p-1">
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
                      className={`flex-1 flex-row items-center justify-center gap-1.5 rounded-xl py-2.5 ${
                        active ? 'bg-primary' : ''
                      }`}>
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
                        className={`text-xs font-bold ${
                          active ? 'text-primary-foreground' : 'text-muted-foreground'
                        }`}>
                        {t.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {/* Hero Amount Input */}
              <Text className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                Amount
              </Text>
              <View
                className={`mt-2 h-14 flex-row items-center rounded-2xl border bg-muted/40 px-4 ${
                  errors.amount
                    ? 'border-destructive'
                    : amountFocused
                      ? 'border-foreground'
                      : 'border-input'
                }`}>
                <Text
                  className={`mr-2 text-xl font-extrabold ${
                    type === 'INCOME'
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-red-500 dark:text-red-400'
                  }`}>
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
                      style={{ paddingVertical: 0 }}
                      className="flex-1 text-2xl font-extrabold tracking-tight text-foreground"
                    />
                  )}
                />
              </View>
              {errors.amount ? (
                <Text className="mt-1.5 text-xs font-medium text-destructive">
                  {errors.amount.message}
                </Text>
              ) : null}
              </View>
            </GlassSurface>

            {/* ===== Category Dropdown ===== */}
            <View className="mb-5">
              <View className="mb-2.5 flex-row items-center justify-between">
                <Text className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                  Category
                </Text>
                <Text className="text-[11px] text-muted-foreground">
                  {categories.length} {type === 'INCOME' ? 'income' : 'expense'} types
                </Text>
              </View>

              <Pressable
                onPress={() => setCategoryPickerOpen(true)}
                className={`h-12 flex-row items-center justify-between rounded-2xl border bg-card px-4 active:bg-accent ${
                  errors.category ? 'border-destructive' : 'border-input'
                }`}>
                <View className="flex-row items-center gap-3">
                  {activeCategoryConfig && category ? (
                    <>
                      <View className="h-8 w-8 items-center justify-center rounded-full bg-secondary">
                        <CategoryIconGlyph
                          category={category}
                          size={15}
                          color={colors.foreground}
                          strokeWidth={1.9}
                        />
                      </View>
                      <Text className="text-sm font-semibold text-foreground">
                        {activeCategoryConfig.label}
                      </Text>
                    </>
                  ) : (
                    <>
                      <View className="h-8 w-8 items-center justify-center rounded-full bg-secondary">
                        <Feather name="tag" size={14} color={colors.mutedForeground} />
                      </View>
                      <Text className="text-sm text-muted-foreground">
                        {type === 'INCOME' ? 'Choose income source' : 'Choose where you spent'}
                      </Text>
                    </>
                  )}
                </View>
                <ChevronDown size={16} color={colors.mutedForeground} />
              </Pressable>
              {errors.category ? (
                <Text className="mt-1.5 text-xs font-medium text-destructive">
                  {errors.category.message}
                </Text>
              ) : null}
            </View>

            {/* ===== Account ===== */}
            <View className="mb-5">
              <Text className="mb-2.5 text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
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
                <Text className="mt-1.5 text-xs font-medium text-destructive">
                  {errors.accountId.message}
                </Text>
              ) : null}
            </View>

            {/* ===== Date & Description Card ===== */}
            <GlassSurface tier="elevated" radius={RADIUS.md} style={{ marginBottom: SPACE.md }}>
              <View style={{ padding: SPACE.sm, gap: SPACE.sm }}>
              {/* Date Selector */}
              <View>
                <View className="mb-2 flex-row items-center justify-between">
                  <Text className="text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                    Date
                  </Text>
                  <View className="flex-row gap-1.5">
                    <Pressable
                      onPress={() => {
                        setValue('date', new Date());
                        setDatePickerOpen(false);
                      }}
                      className={`rounded-full border px-2.5 py-1 ${
                        isToday(date)
                          ? 'border-foreground bg-primary'
                          : 'border-border bg-background'
                      }`}>
                      <Text
                        className={`text-[11px] font-semibold ${
                          isToday(date) ? 'text-primary-foreground' : 'text-muted-foreground'
                        }`}>
                        Today
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() => {
                        setValue('date', subDays(new Date(), 1));
                        setDatePickerOpen(false);
                      }}
                      className={`rounded-full border px-2.5 py-1 ${
                        isYesterday(date)
                          ? 'border-foreground bg-primary'
                          : 'border-border bg-background'
                      }`}>
                      <Text
                        className={`text-[11px] font-semibold ${
                          isYesterday(date) ? 'text-primary-foreground' : 'text-muted-foreground'
                        }`}>
                        Yesterday
                      </Text>
                    </Pressable>
                  </View>
                </View>

                <Pressable
                  onPress={() => setDatePickerOpen((v) => !v)}
                  className={`h-12 flex-row items-center justify-between rounded-2xl border bg-muted/40 px-4 ${
                    datePickerOpen ? 'border-foreground' : 'border-input'
                  }`}>
                  <View className="flex-row items-center gap-2.5">
                    <Calendar size={16} color={colors.mutedForeground} />
                    <Text className="text-sm font-medium text-foreground">{dateLabel}</Text>
                  </View>
                  <Feather
                    name={datePickerOpen ? 'chevron-up' : 'chevron-down'}
                    size={16}
                    color={colors.mutedForeground}
                  />
                </Pressable>

                {datePickerOpen ? (
                  <View className="mt-2.5 overflow-hidden rounded-2xl border border-border bg-background p-2">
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
                <Text className="mb-2 text-[11px] font-bold uppercase tracking-widest text-muted-foreground">
                  Note (optional)
                </Text>
                <Controller
                  control={control}
                  name="description"
                  render={({ field: { value, onChange, onBlur } }) => (
                    <View
                      className={`h-12 flex-row items-center gap-2.5 rounded-2xl border bg-muted/40 px-4 ${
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
                        className="flex-1 text-sm text-foreground"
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
              <View className="mb-4 flex-row items-center gap-2 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3">
                <Feather name="alert-circle" size={16} color={colors.destructive} />
                <Text className="flex-1 text-xs font-medium text-destructive">{error}</Text>
              </View>
            ) : null}

            {/* ===== Submit CTA ===== */}
            <TouchableOpacity
              onPress={() => {
                void handleSubmit(onSubmit)();
              }}
              disabled={saving}
              activeOpacity={0.85}
              className={`h-14 flex-row items-center justify-center gap-2 rounded-2xl bg-primary shadow-sm ${
                saving ? 'opacity-70' : ''
              }`}>
              {saving ? <ActivityIndicator size="small" color={colors.primaryForeground} /> : null}
              <Text className="text-[15px] font-bold text-primary-foreground">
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
        <View className="mb-3 h-11 flex-row items-center gap-2 rounded-2xl border border-input bg-muted/40 px-3.5">
          <Search size={15} color={colors.mutedForeground} />
          <TextInput
            value={categorySearch}
            onChangeText={setCategorySearch}
            placeholder="Search category…"
            placeholderTextColor={colors.mutedForeground}
            className="flex-1 text-sm text-foreground"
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
          style={{ maxHeight: 320 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          {filteredCategories.length === 0 ? (
            <View className="items-center py-8">
              <Text className="text-sm font-semibold text-foreground">No matching categories</Text>
              <Text className="mt-1 text-xs text-muted-foreground">
                Try a different keyword or clear search.
              </Text>
            </View>
          ) : (
            <View className="flex-row flex-wrap justify-between gap-y-2.5 pb-2">
              {filteredCategories.map((c) => {
                const active = c.key === category;
                const tileContent = (
                  <View className="flex-row items-center gap-2.5 px-3 py-3">
                    <View
                      className={`h-9 w-9 shrink-0 items-center justify-center rounded-full ${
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
                      className="flex-1 text-[13px] font-semibold text-foreground">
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
                      <View className="rounded-2xl border border-border bg-card">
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
