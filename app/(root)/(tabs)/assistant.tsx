import { GlassSurface } from '@/components/ui/GlassSurface';
import { CONTROL_HEIGHT, RADIUS, SPACE, TYPE_SCALE } from '@/constants/designTokens';
import { useAccountsQuery } from '@/hooks/queries/useAccountsQuery';
import { useBudgetQuery } from '@/hooks/queries/useBudgetQuery';
import { useTransactionsQuery } from '@/hooks/queries/useTransactionsQuery';
import { askAssistant } from '@/lib/services/assistant';
import { useThemeColors } from '@/lib/theme';
import { useUserStore } from '@/store/userStore';
import { useUser } from '@clerk/expo';
import { Feather } from '@expo/vector-icons';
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

type ChatMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
};

const SUGGESTED_PROMPTS = [
  'How much did I spend on food this month?',
  "What's my biggest expense this week?",
  'Am I over budget anywhere?',
];

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'welcome',
    role: 'assistant',
    content: 'Hi! Ask me anything about your spending or budgets in the last 30 days.',
  },
];

function MessageBubble({ message }: { message: ChatMessage }) {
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
  const colors = useThemeColors();
  const { user } = useUser();
  const currency = useUserStore((s) => s.currency);
  const { refetch: refetchTransactions } = useTransactionsQuery();
  const { refetch: refetchBudget } = useBudgetQuery();
  const { refetch: refetchAccounts } = useAccountsQuery();

  const listRef = useRef<FlatList<ChatMessage>>(null);
  const msgCounterRef = useRef(1);
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [focused, setFocused] = useState(false);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    const sub = Keyboard.addListener('keyboardDidShow', () => {
      listRef.current?.scrollToEnd({ animated: true });
    });
    return () => sub.remove();
  }, []);

  const sendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || sending || !user) return;

    const userMsg: ChatMessage = {
      id: `msg-${msgCounterRef.current++}`,
      role: 'user',
      content: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setSending(true);

    try {
      const [{ data: transactions = [] }, { data: budget = null }, { data: accounts = [] }] =
        await Promise.all([refetchTransactions(), refetchBudget(), refetchAccounts()]);
      const reply = await askAssistant(trimmed, transactions, budget, accounts, currency);
      setMessages((prev) => [
        ...prev,
        { id: `msg-${msgCounterRef.current++}`, role: 'assistant', content: reply },
      ]);
    } catch (err) {
      console.error('Assistant error:', err);
      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${msgCounterRef.current++}`,
          role: 'assistant',
          content: 'Sorry, something went wrong answering that. Try again.',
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
          renderItem={({ item }) => <MessageBubble message={item} />}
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

        {/* Input bar */}
        <View
          className="flex-row items-center border-t border-border bg-background"
          style={{
            gap: SPACE.xs,
            paddingHorizontal: SPACE.sm,
            paddingTop: SPACE.xs,
            paddingBottom: SPACE.sm,
          }}>
          <TextInput
            value={input}
            onChangeText={setInput}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="Ask about your money…"
            placeholderTextColor={colors.mutedForeground}
            editable={!sending}
            style={[
              TYPE_SCALE.body,
              {
                flex: 1,
                height: CONTROL_HEIGHT.input,
                borderRadius: RADIUS.full,
                paddingHorizontal: SPACE.sm,
                paddingVertical: 0,
              },
            ]}
            className={`border bg-muted/40 text-foreground ${
              focused ? 'border-foreground/40' : 'border-input'
            }`}
            onSubmitEditing={() => sendMessage(input)}
            returnKeyType="send"
          />
          <TouchableOpacity
            onPress={() => sendMessage(input)}
            disabled={sending || !input.trim()}
            activeOpacity={0.85}
            style={{
              width: CONTROL_HEIGHT.input,
              height: CONTROL_HEIGHT.input,
              borderRadius: RADIUS.full,
            }}
            className={`items-center justify-center bg-primary ${
              sending || !input.trim() ? 'opacity-50' : ''
            }`}>
            <Feather name="arrow-up" size={18} color={colors.primaryForeground} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
