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
  return (
    <View className={`mb-3 max-w-[85%] ${isUser ? 'self-end' : 'self-start'}`}>
      <View
        className={`rounded-2xl px-4 py-3 ${
          isUser ? 'bg-primary' : 'border border-border bg-card'
        }`}>
        <Text
          className={`text-sm leading-5 ${
            isUser ? 'font-medium text-primary-foreground' : 'text-card-foreground'
          }`}>
          {message.content}
        </Text>
      </View>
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
      <View className="pb-3 pt-4" style={{ paddingHorizontal: 20 }}>
        <Text className="text-2xl font-extrabold tracking-tight text-foreground">AI Assistant</Text>
        <Text className="mt-0.5 text-xs text-muted-foreground">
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
            paddingHorizontal: 20,
            paddingTop: 8,
            paddingBottom: 12,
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
          <View className="gap-2 pb-2" style={{ paddingHorizontal: 20 }}>
            {SUGGESTED_PROMPTS.map((prompt) => (
              <Pressable
                key={prompt}
                onPress={() => sendMessage(prompt)}
                className="self-start rounded-2xl border border-border bg-card px-4 py-2.5 active:bg-accent">
                <Text className="text-xs font-medium text-muted-foreground">{prompt}</Text>
              </Pressable>
            ))}
          </View>
        ) : null}

        {/* Input bar */}
        <View
          className="flex-row items-center gap-2.5 border-t border-border bg-background pb-3 pt-2.5"
          style={{ paddingHorizontal: 20 }}>
          <TextInput
            value={input}
            onChangeText={setInput}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="Ask about your money…"
            placeholderTextColor={colors.mutedForeground}
            editable={!sending}
            className={`flex-1 rounded-full border bg-muted/40 px-4 py-3 text-sm text-foreground ${
              focused ? 'border-foreground' : 'border-input'
            }`}
            onSubmitEditing={() => sendMessage(input)}
            returnKeyType="send"
          />
          <TouchableOpacity
            onPress={() => sendMessage(input)}
            disabled={sending || !input.trim()}
            activeOpacity={0.85}
            className={`h-11 w-11 items-center justify-center rounded-full bg-primary ${
              sending || !input.trim() ? 'opacity-50' : ''
            }`}>
            <Feather name="arrow-up" size={18} color={colors.primaryForeground} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
