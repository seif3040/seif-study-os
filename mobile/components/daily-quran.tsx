import { ActivityIndicator, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { colors } from "@/constants/theme";
import { useAppTheme } from "@/lib/app-theme";
import { trpc } from "@/lib/trpc";

export function DailyQuran({ day }: { day: string }) {
  useAppTheme();
  const styles = buildStyles();
  const verse = trpc.dashboard.dailyQuran.useQuery({ day }, { staleTime: Infinity });
  return <View style={styles.card}>
    <Text style={styles.title}>آية اليوم</Text>
    {verse.isLoading ? <ActivityIndicator color={colors.primary} /> : verse.isError ? <Pressable onPress={() => void verse.refetch()}><Text style={styles.link}>تعذّر تحميل الآية · جرّب تاني</Text></Pressable> : verse.data ? <>
      <Text style={styles.verse}>﴿{verse.data.text}﴾</Text>
      <Text style={styles.note}>السورة {verse.data.surah} · الآية {verse.data.ayah}</Text>
      <View style={styles.explanation}><Text style={styles.label}>التفسير الميسّر</Text><Text style={styles.body}>{verse.data.explanation}</Text>{verse.data.footnotes ? <Text style={styles.note}>{verse.data.footnotes}</Text> : null}</View>
      {verse.data.reflection ? <View style={styles.explanation}><Text style={styles.label}>تأمل ليك النهارده</Text><Text style={styles.body}>{verse.data.reflection}</Text></View> : null}
      {/^https:\/\/[^\s]+$/i.test(verse.data.source) ? <Pressable onPress={() => void Linking.openURL(verse.data!.source)}><Text style={styles.link}>المصدر · موسوعة القرآن الكريم</Text></Pressable> : null}
      {verse.data.edition ? <Text style={styles.note}>مجمع الملك فهد لطباعة المصحف الشريف · الإصدار {verse.data.edition}</Text> : null}
    </> : null}
  </View>;
}

function buildStyles() { return StyleSheet.create({
  card: { backgroundColor: colors.primarySoft, borderColor: colors.border, borderWidth: 1, borderRadius: 21, padding: 17, gap: 11 },
  title: { color: colors.foreground, fontSize: 19, fontWeight: "800", textAlign: "right" },
  verse: { color: colors.foreground, fontSize: 24, fontWeight: "700", textAlign: "right", lineHeight: 42 },
  explanation: { backgroundColor: colors.surface, borderRadius: 17, padding: 12, gap: 7 },
  label: { color: colors.primary, fontWeight: "800", textAlign: "right" },
  body: { color: colors.foreground, lineHeight: 25, textAlign: "right" },
  note: { color: colors.muted, lineHeight: 21, textAlign: "right" },
  link: { color: colors.primary, fontWeight: "700", textAlign: "right" },
}); }
