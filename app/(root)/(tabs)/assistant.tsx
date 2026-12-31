import { ReceiptScannerModal } from '@/components/add-transaction/ReceiptScannerModal';
import { InlineVoiceRecorderBar } from '@/components/assistant/InlineVoiceRecorderBar';
import {
  ProposalSource,
  ProposalStatus,
  TransactionProposal,
  TransactionProposalCard,
} from '@/components/assistant/TransactionProposalCard';
import { GlassSurface } from '@/components/ui/GlassSurface';
import {
  CategoryKey,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
} from '@/constants/categories';
import { CONTROL_HEIGHT, RADIUS, SPACE, TYPE_SCALE } from '@/constants/designTokens';
import { useCreateTransaction } from '@/hooks/mutation/useTransactionMutations';
import { useAccountsQuery } from '@/hooks/queries/useAccountsQuery';
import { useBudgetQuery } from '@/hooks/queries/useBudgetQuery';
import { useTransactionsQuery } from '@/hooks/queries/useTransactionsQuery';
import { suppressNextBiometricLock } from '@/lib/biometricLock';
import { askAssistant } from '@/lib/services/assistant';
import {
  ExtractedTransaction,
  extractTransactionFromReceipt,
  extractTransactionFromVoice,
} from '@/lib/services/extractTransaction';
import { getUserFriendlyError } from '@/lib/utils/network';
import { THEME, useAppTheme, useThemeColors } from '@/lib/theme';
import { useUserStore } from '@/store/userStore';
import { useUser } from '@clerk/expo';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { Camera, Mic, Paperclip, Send } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type ChatMessage =
  | {
      id: string;
      kind: 'text';
      role: 'user' | 'assistant';
      content: string;
    }
  | {
      id: string;
      kind: 'proposal';
      role: 'assistant';
      proposal: TransactionProposal;
      status: ProposalStatus;
    };

const SUGGESTED_PROMPTS = [
  'How much did I spend on food this month?',
  "What's my biggest expense this week?",
  'Am I over budget anywhere?',
];

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'welcome',
    kind: 'text',
    role: 'assistant',
    content:
      'Hi! Ask me anything about your spending, or tap the mic, camera, or paperclip to scan & log an expense or income.',
  },
];

function MessageBubble({ message }: { message: Extract<ChatMessage, { kind: 'text' }> }) {
  const isUser = message.role === 'user';
  if (isUser) {
    return (
      <View className="mb-3 max-w-[85%] self-end">
        <View
          style={{
            borderRadius: RADIUS.md,
            paddingHorizontal: SPACE.sm,
            paddingVertical: SPACE.xs + SPACE.tight,
          }}
          className="bg-primary">
          <Text style={TYPE_SCALE.body} className="text-primary-foreground">
            {message.content}
          </Text>
        </View>
      </View>
    );
  }
  return (
    <View className="mb-3 max-w-[85%] self-start">
      <GlassSurface tier="elevated" radius={RADIUS.md}>
        <View style={{ paddingHorizontal: SPACE.sm, paddingVertical: SPACE.xs + SPACE.tight }}>
          <Text style={TYPE_SCALE.body} className="text-card-foreground">
            {message.content}
          </Text>
        </View>
      </GlassSurface>
    </View>
  );
}

export default function AssistantScreen() {
  const { isDark } = useAppTheme();
  const colors = useThemeColors();
  const { user } = useUser();
  const currency = useUserStore((s) => s.currency);
  const { refetch: refetchTransactions } = useTransactionsQuery();
  const { refetch: refetchBudget } = useBudgetQuery();
  const { data: accounts = [], refetch: refetchAccounts } = useAccountsQuery();
  const { mutateAsync: createTransaction } = useCreateTransaction();

  const listRef = useRef<FlatList<ChatMessage>>(null);
  const msgCounterRef = useRef(1);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [focused, setFocused] = useState(false);
  const [sending, setSending] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [voiceOpen, setVoiceOpen] = useState(false);

  const composerBg = isDark ? 'rgba(28, 28, 32, 0.94)' : 'rgba(243, 241, 241, 0.96)';
  const composerBorder = focused
    ? isDark
      ? 'rgba(255, 255, 255, 0.28)'
      : 'rgba(12, 10, 9, 0.28)'
    : isDark
      ? 'rgba(255, 255, 255, 0.12)'
      : 'rgba(12, 10, 9, 0.10)';
  const accent = isDark ? THEME.dark.chart2 : THEME.light.chart2;

  const defaultAccountId =
    accounts.find((a) => a.is_default)?.id ?? accounts[0]?.id ?? '';

  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      listRef.current?.scrollToEnd({ animated: true });
    });
    return () => sub.remove();
  }, []);

  const pushExtractedProposal = (
    extracted: ExtractedTransaction,
    source: ProposalSource
  ) => {
    const type = extracted.type === 'INCOME' ? 'INCOME' : 'EXPENSE';
    const validCategories =
      type === 'INCOME' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    const fallbackCategory: CategoryKey = validCategories[0].key;
    const category =
      extracted.category &&
      validCategories.some((c) => c.key === extracted.category)
        ? (extracted.category as CategoryKey)
        : fallbackCategory;

    const parsedDate = extracted.date ? new Date(extracted.date) : new Date();
    const isoDate = Number.isNaN(parsedDate.getTime())
      ? new Date().toISOString()
      : parsedDate.toISOString();

    if (!extracted.amount || extracted.amount <= 0) {
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${msgCounterRef.current++}`,
          kind: 'text',
          role: 'assistant',
          content:
            'I could not detect a clear amount from that. Please try a clearer photo, file, or voice note.',
        },
      ]);
      return;
    }

    setMessages((prev) => [
      ...prev,
      {
        id: `msg-${msgCounterRef.current++}`,
        kind: 'proposal',
        role: 'assistant',
        status: 'pending',
        proposal: {
          type,
          amount: extracted.amount,
          category,
          description: extracted.description ?? null,
          date: isoDate,
          source,
          accountId: defaultAccountId,
          voiceTranscript: extracted.transcript ?? null,
        },
      },
    ]);
  };

  const handleAnalyzeFile = async (
    base64: string,
    mimeType: string,
    userLabel: string,
    source: ProposalSource
  ) => {
    if (sending || !user) return;
    setMessages((prev) => [
      ...prev,
      {
        id: `msg-${msgCounterRef.current++}`,
        kind: 'text',
        role: 'user',
        content: userLabel,
      },
    ]);
    setSending(true);
    try {
      const extracted = await extractTransactionFromReceipt(base64, mimeType);
      pushExtractedProposal(extracted, source);
    } catch (err) {
      console.error('Receipt/file extraction failed:', err);
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${msgCounterRef.current++}`,
          kind: 'text',
          role: 'assistant',
          content: getUserFriendlyError(
            err,
            "Couldn't analyze that file. Please try again."
          ),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleReceiptCaptured = (base64: string, mimeType: string) => {
    setScannerOpen(false);
    void handleAnalyzeFile(base64, mimeType, 'Scanned a receipt', 'camera');
  };

  const handlePickDocument = async () => {
    if (sending) return;
    suppressNextBiometricLock();
    const res = await DocumentPicker.getDocumentAsync({
      type: ['image/*', 'application/pdf'],
      copyToCacheDirectory: true,
    });
    if (res.canceled || !res.assets?.[0]) return;

    const asset = res.assets[0];
    setSending(true);
    try {
      const base64 = await new File(asset.uri).base64();
      const mimeType = asset.mimeType ?? 'image/jpeg';
      setSending(false);
      await handleAnalyzeFile(
        base64,
        mimeType,
        `Attached file: ${asset.name}`,
        'file'
      );
    } catch (err) {
      setSending(false);
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${msgCounterRef.current++}`,
          kind: 'text',
          role: 'assistant',
          content: getUserFriendlyError(err, "Couldn't read that file."),
        },
      ]);
    }
  };

  const handleInlineVoiceSend = async (base64: string, mimeType: string) => {
    setVoiceOpen(false);
    if (sending || !user) return;
    setSending(true);
    try {
      const extracted = await extractTransactionFromVoice(base64, mimeType);
      const label = extracted.transcript
        ? `Voice: "${extracted.transcript}"`
        : 'Sent a voice note';
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${msgCounterRef.current++}`,
          kind: 'text',
          role: 'user',
          content: label,
        },
      ]);
      pushExtractedProposal(extracted, 'voice');
    } catch (err) {
      console.error('Voice extraction failed:', err);
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${msgCounterRef.current++}`,
          kind: 'text',
          role: 'assistant',
          content: getUserFriendlyError(
            err,
            "Couldn't understand that voice note. Please try again."
          ),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  const handleProposalConfirm = async (messageId: string) => {
    if (!user) return;
    const target = messages.find(
      (m): m is Extract<ChatMessage, { kind: 'proposal' }> =>
        m.id === messageId && m.kind === 'proposal'
    );
    if (!target || target.status !== 'pending') return;
    const amount = target.proposal.amount;
    if (!amount || amount <= 0) return;

    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, status: 'saving' } : m))
    );

    const { proposal } = target;
    try {
      const { error } = await createTransaction({
        user_id: user.id,
        account_id: proposal.accountId || defaultAccountId,
        type: proposal.type,
        amount,
        category: proposal.category,
        description: proposal.description,
        date: proposal.date,
        input_method:
          proposal.source === 'voice' ? 'VOICE' : 'RECEIPT_SCAN',
        voice_transcript:
          proposal.source === 'voice' ? (proposal.voiceTranscript ?? null) : null,
      });

      if (error) {
        setMessages((prev) => [
          ...prev.map((m) =>
            m.id === messageId ? { ...m, status: 'pending' as const } : m
          ),
          {
            id: `msg-${msgCounterRef.current++}`,
            kind: 'text',
            role: 'assistant',
            content: getUserFriendlyError(error, "Couldn't save transaction."),
          },
        ]);
        return;
      }

      setMessages((prev) =>
        prev.map((m) => (m.id === messageId ? { ...m, status: 'saved' } : m))
      );
    } catch (err) {
      setMessages((prev) => [
        ...prev.map((m) =>
          m.id === messageId ? { ...m, status: 'pending' as const } : m
        ),
        {
          id: `msg-${msgCounterRef.current++}`,
          kind: 'text',
          role: 'assistant',
          content: getUserFriendlyError(err, "Couldn't save transaction."),
        },
      ]);
    }
  };

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending || !user) return;

    const userMsg: ChatMessage = {
      id: `msg-${msgCounterRef.current++}`,
      kind: 'text',
      role: 'user',
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const [{ data: transactions = [] }, { data: budget = null }, { data: latestAccounts = [] }] =
        await Promise.all([refetchTransactions(), refetchBudget(), refetchAccounts()]);
      const reply = await askAssistant(trimmed, transactions, budget, latestAccounts, currency);
      setMessages((prev) => [
        ...prev,
        { id: `msg-${msgCounterRef.current++}`, kind: 'text', role: 'assistant', content: reply },
      ]);
    } catch (err) {
      console.error('Assistant error:', err);
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${msgCounterRef.current++}`,
          kind: 'text',
          role: 'assistant',
          content: getUserFriendlyError(
            err,
            'Sorry, something went wrong answering that. Try again.'
          ),
        },
      ]);
    } finally {
      setSending(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top', 'left', 'right']}>
      {/* Header */}
      <View
        style={{
          paddingHorizontal: SPACE.sm,
          paddingTop: SPACE.sm,
          paddingBottom: SPACE.xs,
        }}>
        <Text style={TYPE_SCALE.title} className="text-foreground">
          AI Assistant
        </Text>
        <Text style={[TYPE_SCALE.caption, { marginTop: 2 }]} className="text-muted-foreground">
          Insights from your last 30 days & monthly budget
        </Text>
      </View>

      <KeyboardAvoidingView
        behavior="padding"
        keyboardVerticalOffset={Platform.OS === 'ios' ? -70 : 0}
        className="flex-1">
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) =>
            item.kind === 'proposal' ? (
              <TransactionProposalCard
                proposal={item.proposal}
                status={item.status}
                accounts={accounts}
                currency={currency}
                onSelectAccount={(accountId) =>
                  setMessages((prev) =>
                    prev.map((m) =>
                      m.id === item.id && m.kind === 'proposal'
                        ? { ...m, proposal: { ...m.proposal, accountId } }
                        : m
                    )
                  )
                }
                onToggleType={() =>
                  setMessages((prev) =>
                    prev.map((m) => {
                      if (m.id !== item.id || m.kind !== 'proposal') return m;
                      const nextType = m.proposal.type === 'EXPENSE' ? 'INCOME' : 'EXPENSE';
                      const nextCategory =
                        nextType === 'INCOME'
                          ? INCOME_CATEGORIES[0].key
                          : EXPENSE_CATEGORIES[0].key;
                      return {
                        ...m,
                        proposal: {
                          ...m.proposal,
                          type: nextType,
                          category: nextCategory,
                        },
                      };
                    })
                  )
                }
                onConfirm={() => void handleProposalConfirm(item.id)}
                onCancel={() =>
                  setMessages((prev) =>
                    prev.map((m) =>
                      m.id === item.id && m.kind === 'proposal'
                        ? { ...m, status: 'cancelled' }
                        : m
                    )
                  )
                }
              />
            ) : (
              <MessageBubble message={item} />
            )
          }
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          contentContainerStyle={{
            paddingHorizontal: SPACE.sm,
            paddingTop: SPACE.xs,
            paddingBottom: SPACE.sm,
          }}
          ListFooterComponent={
            sending ? (
              <View className="mb-3 self-start rounded-2xl border border-border bg-card px-4 py-3">
                <ActivityIndicator size="small" color={colors.foreground} />
              </View>
            ) : undefined
          }
        />

        {messages.length <= 1 ? (
          <View style={{ gap: SPACE.xs, paddingHorizontal: SPACE.sm, paddingBottom: SPACE.xs }}>
            {SUGGESTED_PROMPTS.map((prompt) => (
              <Pressable
                key={prompt}
                onPress={() => sendMessage(prompt)}
                style={{
                  borderRadius: RADIUS.md,
                  paddingHorizontal: SPACE.sm,
                  paddingVertical: SPACE.xs,
                }}
                className="self-start border border-border bg-card active:bg-accent">
                <Text style={TYPE_SCALE.caption} className="text-muted-foreground">
                  {prompt}
                </Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        {/* WhatsApp-style Input Bar OR Inline Voice Recorder */}
        {voiceOpen ? (
          <InlineVoiceRecorderBar
            onCancel={() => setVoiceOpen(false)}
            onSend={(base64, mimeType) => void handleInlineVoiceSend(base64, mimeType)}
            onError={(message) =>
              setMessages((prev) => [
                ...prev,
                {
                  id: `msg-${msgCounterRef.current++}`,
                  kind: 'text',
                  role: 'assistant',
                  content: message,
                },
              ])
            }
          />
        ) : (
          <View
            className="flex-row items-center border-t border-border bg-background"
            style={{
              gap: SPACE.xs,
              paddingHorizontal: SPACE.sm,
              paddingTop: SPACE.xs,
              paddingBottom: SPACE.sm,
            }}>
            <View
              style={{
                flex: 1,
                minHeight: CONTROL_HEIGHT.input,
                borderRadius: RADIUS.full,
                borderWidth: 1,
                borderColor: composerBorder,
                backgroundColor: composerBg,
                paddingLeft: SPACE.sm,
                paddingRight: SPACE.xs,
                flexDirection: 'row',
                alignItems: 'center',
                gap: SPACE.tight,
              }}>
              <TextInput
                value={input}
                onChangeText={setInput}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                placeholder="Ask or log with AI…"
                placeholderTextColor={colors.mutedForeground}
                editable={!sending}
                style={[
                  TYPE_SCALE.body,
                  {
                    flex: 1,
                    height: CONTROL_HEIGHT.input,
                    paddingVertical: 0,
                  },
                ]}
                className="text-foreground"
                onSubmitEditing={() => sendMessage(input)}
                returnKeyType="send"
              />

              <Pressable
                onPress={() => void handlePickDocument()}
                disabled={sending}
                hitSlop={6}
                style={{
                  width: CONTROL_HEIGHT.compact,
                  height: CONTROL_HEIGHT.compact,
                  borderRadius: RADIUS.full,
                }}
                className="items-center justify-center active:bg-accent">
                <Paperclip size={18} color={colors.mutedForeground} />
              </Pressable>

              <Pressable
                onPress={() => setScannerOpen(true)}
                disabled={sending}
                hitSlop={6}
                style={{
                  width: CONTROL_HEIGHT.compact,
                  height: CONTROL_HEIGHT.compact,
                  borderRadius: RADIUS.full,
                }}
                className="items-center justify-center active:bg-accent">
                <Camera size={18} color={colors.mutedForeground} />
              </Pressable>
            </View>

            <TouchableOpacity
              onPress={() => {
                if (input.trim().length > 0) {
                  void sendMessage(input);
                } else {
                  setVoiceOpen(true);
                }
              }}
              disabled={sending}
              activeOpacity={0.85}
              style={{
                width: CONTROL_HEIGHT.input,
                height: CONTROL_HEIGHT.input,
                borderRadius: RADIUS.full,
                backgroundColor: accent,
                opacity: sending ? 0.5 : 1,
              }}
              className="items-center justify-center">
              {input.trim().length > 0 ? (
                <Send size={18} color="#FAFAFA" />
              ) : (
                <Mic size={19} color="#FAFAFA" />
              )}
            </TouchableOpacity>
          </View>
        )}
      </KeyboardAvoidingView>

      <ReceiptScannerModal
        visible={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onCaptured={handleReceiptCaptured}
        secondaryActionLabel="Chat"
      />
    </SafeAreaView>
  );
}
