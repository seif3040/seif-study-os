import { ActivityIndicator, Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "@/constants/theme";
import { useAppTheme } from "@/lib/app-theme";
import { trpc } from "@/lib/trpc";

const sections = [["tasks", "المهام"], ["lessons", "الدروس"], ["chats", "محادثات جارفيس"]] as const;
export function StudyTrash() {
  useAppTheme();
  const styles = buildStyles();
  const utils = trpc.useUtils();
  const trash = trpc.trash.list.useQuery();
  const restore = trpc.trash.restore.useMutation({ onSuccess: async () => { await utils.invalidate(); } });
  const total = sections.reduce((sum, [kind]) => sum + (trash.data?.[kind].length ?? 0), 0);
  return <View style={styles.card}><Text style={styles.heading}>سلة المحذوفات</Text>
    {trash.isLoading ? <ActivityIndicator color={colors.primary} /> : trash.isError ? <Pressable onPress={() => void trash.refetch()}><Text style={styles.link}>تعذّر تحميل السلة · جرّب تاني</Text></Pressable> : !total ? <Text style={styles.note}>السلة فاضية.</Text> : sections.map(([kind, label]) => {
      const rows = trash.data?.[kind] ?? [];
      return rows.length ? <View key={kind} style={styles.group}><Text style={styles.label}>{label} · {rows.length}</Text>{rows.map(item => <View key={item.id} style={styles.row}><Text style={styles.note}>{item.title}</Text><Pressable disabled={restore.isPending} onPress={() => restore.mutate({ kind, id: item.id })}><Text style={styles.link}>استرجاع</Text></Pressable></View>)}</View> : null;
    })}
    {restore.isError ? <Text accessibilityRole="alert" style={styles.error}>{restore.error.message}</Text> : null}
  </View>;
}
function buildStyles() { return StyleSheet.create({
  card: { backgroundColor: colors.surface, borderColor: colors.border, borderWidth: 1, borderRadius: 21, padding: 15, gap: 12 },
  group: { gap: 8 }, row: { borderTopColor: colors.border, borderTopWidth: 1, paddingTop: 8, flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between", gap: 12 },
  heading: { color: colors.foreground, fontWeight: "900", textAlign: "right", fontSize: 17 },
  label: { color: colors.foreground, fontWeight: "800", textAlign: "right" },
  note: { color: colors.muted, textAlign: "right", flexShrink: 1 },
  link: { color: colors.primary, fontWeight: "800" },
  error: { color: colors.error, textAlign: "right" },
}); }
