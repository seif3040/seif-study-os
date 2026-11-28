import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import { Page, Card, Action, Field, State, ui } from "@/components/native-ui";
import { trpc } from "@/lib/trpc";
import { plannerToday } from "@shared/studyPlanner";
export default function ExamsFlashcardsScreen() {
  const utils = trpc.useUtils();
  const exams = trpc.exams.list.useQuery();
  const decks = trpc.flashcards.list.useQuery();
  const [examTitle, setExamTitle] = useState("");
  const [deckTitle, setDeckTitle] = useState("");
  const [deckId, setDeckId] = useState<number>();
  const [examId, setExamId] = useState<number>();
  const [prompt, setPrompt] = useState("");
  const [answer, setAnswer] = useState("");
  const [total, setTotal] = useState("");
  const [correct, setCorrect] = useState("");
  const [revealed, setRevealed] = useState<number>();
  const createExam = trpc.exams.create.useMutation({ onSuccess: () => { setExamTitle(""); void utils.exams.list.invalidate(); } });
  const createDeck = trpc.flashcards.createDeck.useMutation({ onSuccess: () => { setDeckTitle(""); void utils.flashcards.list.invalidate(); } });
  const createCard = trpc.flashcards.create.useMutation({ onSuccess: () => { setPrompt(""); setAnswer(""); void utils.flashcards.list.invalidate(); } });
  const review = trpc.flashcards.review.useMutation({ onSuccess: () => { setRevealed(undefined); void utils.flashcards.list.invalidate(); } });
  const attempt = trpc.exams.completeAttempt.useMutation({ onSuccess: () => { setExamId(undefined); setTotal(""); setCorrect(""); void utils.exams.list.invalidate(); void utils.dashboard.invalidate(); } });
  const selected = decks.data?.find(item => item.id === deckId) ?? decks.data?.[0];
  const validScore = total !== "" && correct !== "" && Number.isInteger(+total) && Number.isInteger(+correct) && +total > 0 && +total <= 500 && +correct >= 0 && +correct <= +total;
  return <Page title="الامتحانات والفلاش كاردز">
    <State loading={exams.isLoading} error={exams.error} retry={() => void exams.refetch()} />
    <Card><Field value={examTitle} onChangeText={setExamTitle} maxLength={200} placeholder="اسم امتحان جديد" /><Action title="إضافة الامتحان" disabled={!examTitle.trim() || createExam.isPending} onPress={() => createExam.mutate({ title: examTitle.trim() })} /></Card>
    {(exams.data ?? []).filter(item => !item.exam.archivedAt).map(item => <Card key={item.exam.id}><Text style={ui.heading}>{item.exam.title}</Text><Text style={ui.muted}>{item.subject ?? "بدون مادة"} · الجاهزية {item.readiness.score}%</Text><Action title="تسجيل نتيجة امتحان" onPress={() => setExamId(item.exam.id)} />
      {examId === item.exam.id && <><Field value={total} onChangeText={setTotal} keyboardType="number-pad" placeholder="عدد الأسئلة" /><Field value={correct} onChangeText={setCorrect} keyboardType="number-pad" placeholder="عدد الإجابات الصحيحة" /><Action title="حفظ نتيجة النهارده" disabled={!validScore || attempt.isPending} onPress={() => attempt.mutate({ examId: item.exam.id, takenOn: plannerToday(), totalQuestions: +total, correctAnswers: +correct, difficulty: "medium", missedTopics: [] })} /></>}
    </Card>)}
    <Card><Text style={ui.heading}>مجموعة فلاش كاردز</Text><Field value={deckTitle} onChangeText={setDeckTitle} maxLength={180} placeholder="اسم المجموعة" /><Action title="أضف مجموعة" disabled={!deckTitle.trim() || createDeck.isPending} onPress={() => createDeck.mutate({ title: deckTitle.trim() })} /></Card>
    <View style={ui.chips}>{decks.data?.map(deck => <Pressable key={deck.id} onPress={() => { setDeckId(deck.id); setRevealed(undefined); }}><Text style={ui.link}>{deck.title}</Text></Pressable>)}</View>
    {selected && <>
      <Card><Text style={ui.heading}>إضافة إلى {selected.title}</Text><Field value={prompt} onChangeText={setPrompt} multiline placeholder="السؤال" maxLength={10000} /><Field value={answer} onChangeText={setAnswer} multiline placeholder="الإجابة" maxLength={10000} /><Action title="احفظ الكارت" disabled={!prompt.trim() || !answer.trim() || createCard.isPending} onPress={() => createCard.mutate({ deckId: selected.id, prompt: prompt.trim(), answer: answer.trim() })} /></Card>
      {selected.cards.map(card => <Card key={card.id}><Text style={ui.heading}>{card.prompt}</Text>{revealed === card.id ? <><Text style={ui.text}>{card.answer}</Text><View style={ui.chips}>{(["again","good","mastered"] as const).map(result => <Pressable key={result} disabled={review.isPending} onPress={() => review.mutate({ cardId: card.id, result })}><Text style={ui.link}>{result === "again" ? "راجع تاني" : result === "good" ? "عرفتها" : "أتقنتها"}</Text></Pressable>)}</View></> : <Action title="إظهار الإجابة" onPress={() => setRevealed(card.id)} />}</Card>)}
    </>}
  </Page>;
}
