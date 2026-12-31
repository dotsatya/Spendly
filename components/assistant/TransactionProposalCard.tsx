import { ActivityIndicator, Pressable, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import {
  ArrowDownRight,
  ArrowUpRight,
  Camera,
  Check,
  CheckCircle2,
  FileText,
  Mic,
  X,
} from 'lucide-react-native';
import { GlassSurface } from '@/components/ui/GlassSurface';
import { CategoryKey, getCategoryConfig } from '@/constants/categories';
import { CONTROL_HEIGHT, RADIUS, SPACE, TABULAR_NUMS, TYPE_SCALE } from '@/constants/designTokens';
import { Account } from '@/lib/services/accounts';
import { TransactionType } from '@/lib/services/transactions';
import { useThemeColors } from '@/lib/theme';
import { formatPrice } from '@/lib/utils/utils';
import { format, isValid } from 'date-fns';

export type ProposalSource = 'camera' | 'file' | 'voice';
export type ProposalStatus = 'pending' | 'saving' | 'saved' | 'cancelled';

export interface TransactionProposal {
  type: TransactionType;
  amount: number | null;
  category: CategoryKey;
  description: string | null;
  date: string;
  source: ProposalSource;
  accountId: string;
  voiceTranscript?: string | null;
}

const SOURCE_META: Record<ProposalSource, { label: string; Icon: typeof Camera }> = {
  camera: { label: 'Receipt Scan', Icon: Camera },
  file: { label: 'File Scan', Icon: FileText },
  voice: { label: 'Voice Log', Icon: Mic },
};

export function TransactionProposalCard({
  proposal,
  status,
  accounts,
  currency,
  onSelectAccount,
  onToggleType,
  onConfirm,
  onCancel,
}: {
  proposal: TransactionProposal;
  status: ProposalStatus;
  accounts: Account[];
  currency: string;
  onSelectAccount: (accountId: string) => void;
  onToggleType: () => void;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const colors = useThemeColors();
  const isEditable = status === 'pending';
  const isSaving = status === 'saving';
  const isIncome = proposal.type === 'INCOME';
  const { label: sourceLabel, Icon: SourceIcon } = SOURCE_META[proposal.source];
  const categoryConfig = getCategoryConfig(proposal.category);

  const parsedDate = new Date(proposal.date);
  const formattedDate = isValid(parsedDate) ? format(parsedDate, 'd MMM yyyy') : 'Today';

  const canConfirm =
    isEditable &&
    proposal.amount !== null &&
    proposal.amount > 0 &&
    Boolean(proposal.accountId);

  return (
    <View className="mb-3 max-w-[92%] self-start" style={{ width: '92%' }}>
      <GlassSurface tier="elevated" radius={RADIUS.lg}>
        <View style={{ padding: SPACE.sm, gap: SPACE.xs + SPACE.tight }}>
          {/* Top badge row */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.tight }}>
              <SourceIcon size={13} color={colors.mutedForeground} />
              <Text style={TYPE_SCALE.caption} className="text-muted-foreground">
                {sourceLabel} · Confirm details
              </Text>
            </View>

            <Pressable
              disabled={!isEditable}
              onPress={onToggleType}
              style={{
                borderRadius: RADIUS.full,
                paddingHorizontal: SPACE.xs,
                paddingVertical: SPACE.tight,
                flexDirection: 'row',
                alignItems: 'center',
                gap: SPACE.tight,
              }}
              className={isIncome ? 'bg-green-500/15' : 'bg-red-500/15'}>
              {isIncome ? (
                <ArrowUpRight size={13} color="#16A34A" />
              ) : (
                <ArrowDownRight size={13} color="#DC2626" />
              )}
              <Text
                style={[
                  TYPE_SCALE.caption,
                  { fontWeight: '700', color: isIncome ? '#16A34A' : '#DC2626' },
                ]}>
                {isIncome ? 'Income' : 'Expense'}
              </Text>
            </Pressable>
          </View>

          {/* Amount + Category */}
          <View>
            <Text style={[TYPE_SCALE.title, TABULAR_NUMS]} className="text-foreground">
              {proposal.amount && proposal.amount > 0
                ? formatPrice(proposal.amount, currency)
                : 'Amount not detected'}
            </Text>
            <Text style={[TYPE_SCALE.body, { marginTop: 2 }]} className="text-foreground">
              {categoryConfig.label}
              {proposal.description ? ` · ${proposal.description}` : ''}
            </Text>
            <Text style={[TYPE_SCALE.caption, { marginTop: 2 }]} className="text-muted-foreground">
              {formattedDate}
            </Text>
          </View>

          {/* Account selector */}
          {accounts.length > 0 && (isEditable || isSaving) ? (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ gap: SPACE.xs }}>
              {accounts.map((acc) => {
                const selected = acc.id === proposal.accountId;
                return (
                  <Pressable
                    key={acc.id}
                    disabled={!isEditable}
                    onPress={() => onSelectAccount(acc.id)}
                    style={{
                      height: CONTROL_HEIGHT.pill,
                      borderRadius: RADIUS.full,
                      paddingHorizontal: SPACE.xs + SPACE.tight,
                      justifyContent: 'center',
                    }}
                    className={`border ${
                      selected
                        ? 'border-foreground bg-foreground'
                        : 'border-border bg-secondary/70'
                    }`}>
                    <Text
                      style={[TYPE_SCALE.caption, { fontWeight: '600' }]}
                      className={selected ? 'text-background' : 'text-foreground'}>
                      {acc.name}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          ) : null}

          {/* Action / Status footer */}
          {status === 'saved' ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: SPACE.xs,
                paddingTop: SPACE.tight,
              }}>
              <CheckCircle2 size={16} color="#16A34A" />
              <Text style={[TYPE_SCALE.caption, { fontWeight: '600', color: '#16A34A' }]}>
                Added to your transactions
              </Text>
            </View>
          ) : status === 'cancelled' ? (
            <Text style={TYPE_SCALE.caption} className="text-muted-foreground">
              Cancelled · Not saved
            </Text>
          ) : (
            <View style={{ flexDirection: 'row', gap: SPACE.xs, paddingTop: SPACE.tight }}>
              <TouchableOpacity
                onPress={onCancel}
                disabled={isSaving}
                activeOpacity={0.8}
                style={{
                  flex: 1,
                  height: CONTROL_HEIGHT.compact,
                  borderRadius: RADIUS.md,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: SPACE.tight,
                }}
                className="border border-border bg-secondary">
                <X size={15} color={colors.foreground} />
                <Text style={[TYPE_SCALE.caption, { fontWeight: '600' }]} className="text-foreground">
                  Cancel
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                onPress={onConfirm}
                disabled={!canConfirm || isSaving}
                activeOpacity={0.85}
                style={{
                  flex: 1.5,
                  height: CONTROL_HEIGHT.compact,
                  borderRadius: RADIUS.md,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: SPACE.tight,
                }}
                className={`bg-primary ${!canConfirm || isSaving ? 'opacity-50' : ''}`}>
                {isSaving ? (
                  <ActivityIndicator size="small" color={colors.primaryForeground} />
                ) : (
                  <Check size={15} color={colors.primaryForeground} />
                )}
                <Text
                  style={[TYPE_SCALE.caption, { fontWeight: '700' }]}
                  className="text-primary-foreground">
                  {isSaving ? 'Saving…' : 'Confirm & Add'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </GlassSurface>
    </View>
  );
}
