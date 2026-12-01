import React from "react";
import {render,fireEvent,waitFor} from "@testing-library/react-native";
import {NativeSleepPrompt,HybridHomeworkPrompt,NativeStudyPrompts} from "../components/StudyPrompts";
import {ThemeProvider} from "../hooks/use-theme";
const mockSleep=jest.fn(),mockFinish=jest.fn(),mockInvalidate=jest.fn(()=>Promise.resolve()),mockSet=jest.fn();
let mockReview=[];
const mockUtils={invalidate:mockInvalidate,planner:{list:{invalidate:mockInvalidate},hybridHomeworkReview:{setData:mockSet}},analytics:{overview:{invalidate:mockInvalidate}}};
jest.mock("../hooks/use-mobile-auth",()=>({useMobileAuth:()=>({authenticated:true})}));
jest.mock("../lib/trpc",()=>({trpc:{useUtils:()=>mockUtils,planner:{
 list:{useQuery:()=>({data:{sleepLogs:{}}})},hybridHomeworkReview:{useQuery:()=>({data:mockReview,isPending:false,isError:false})},
 logSleep:{useMutation:()=>({mutateAsync:mockSleep,isPending:false})},finishHybridHomeworkReview:{useMutation:()=>({mutateAsync:mockFinish,isPending:false})}
}}}));
const entries=[{key:"a",subject:"إنجليزي",lessonTitles:["محاضرة ١"],day:"2026-11-29",source:{teacherName:"مدرس ١"}},{key:"b",subject:"تاريخ",lessonTitles:["محاضرة ٢"],day:"2026-11-30",source:{teacherName:"مدرس ٢"}}];
beforeEach(()=>{jest.clearAllMocks();mockReview=[];mockSleep.mockResolvedValue({});mockFinish.mockResolvedValue({})});
const renderSleep=(close=jest.fn())=>({close,...render(<ThemeProvider><NativeSleepPrompt day="2026-12-01" onClose={close}/></ThemeProvider>)});
const fill=s=>{fireEvent.changeText(s.getByLabelText("نمت الساعة"),"23:30");fireEvent.changeText(s.getByLabelText("صحيت الساعة"),"08:00")};
test("sleep records overnight duration for the correct Cairo day",async()=>{const s=renderSleep();fill(s);expect(s.getByText("مدة النوم · ٨٫٥ ساعة")).toBeTruthy();fireEvent.press(s.getByText("احفظ نوم النهارده"));await waitFor(()=>expect(s.close).toHaveBeenCalled());expect(mockSleep).toHaveBeenCalledWith({day:"2026-12-01",bed:"23:30",wake:"08:00"})});
test("invalid clock values cannot be saved and skipping does not write sleep data",()=>{const s=renderSleep();fireEvent.changeText(s.getByLabelText("نمت الساعة"),"25:30");fireEvent.changeText(s.getByLabelText("صحيت الساعة"),"08:00");fireEvent.press(s.getByText("احفظ نوم النهارده"));expect(mockSleep).not.toHaveBeenCalled();fireEvent.press(s.getByText("هسجّل بعدين"));expect(s.close).toHaveBeenCalled()});
test("failed sleep save retains both fields and supports retry",async()=>{mockSleep.mockRejectedValueOnce(Error("offline"));const s=renderSleep();fill(s);fireEvent.press(s.getByText("احفظ نوم النهارده"));await s.findByRole("alert");expect(s.getByLabelText("نمت الساعة").props.value).toBe("23:30");expect(s.close).not.toHaveBeenCalled();fireEvent.press(s.getByText("احفظ نوم النهارده"));await waitFor(()=>expect(s.close).toHaveBeenCalled())});
test("sleep ignores a duplicate save while the first request is pending",()=>{mockSleep.mockReturnValue(new Promise(()=>{}));const s=renderSleep();fill(s);fireEvent.press(s.getByText("احفظ نوم النهارده"));fireEvent.press(s.getByText("احفظ نوم النهارده"));fireEvent.press(s.getByText("هسجّل بعدين"));expect(mockSleep).toHaveBeenCalledTimes(1);expect(s.close).not.toHaveBeenCalled()});
test("homework review requires answers for every subject and preserves false answers",async()=>{const s=render(<ThemeProvider><HybridHomeworkPrompt entries={entries}/></ThemeProvider>);fireEvent.press(s.getByText("المادة اللي بعدها"));expect(s.queryByText("محاضرة ٢")).toBeNull();fireEvent.press(s.getByText("لسه ما شوفتهاش"));fireEvent.press(s.getByText("المادة اللي بعدها"));fireEvent.press(s.getByText("شوفتها"));fireEvent.press(s.getByText("احفظ الإجابات"));await waitFor(()=>expect(mockSet).toHaveBeenCalledWith(undefined,[]));expect(mockFinish).toHaveBeenCalledWith([{key:"a",watched:false},{key:"b",watched:true}])});
test("failed homework review retains selected answers",async()=>{mockFinish.mockRejectedValueOnce(Error("offline"));const s=render(<ThemeProvider><HybridHomeworkPrompt entries={[entries[0]]}/></ThemeProvider>);fireEvent.press(s.getByText("لسه ما شوفتهاش"));fireEvent.press(s.getByText("احفظ الإجابات"));await s.findByRole("alert");expect(s.getByText("✓ لسه ما شوفتهاش")).toBeTruthy();expect(mockSet).not.toHaveBeenCalled()});
test("homework migration review takes priority over the sleep prompt",()=>{mockReview=entries;const s=render(<ThemeProvider><NativeStudyPrompts/></ThemeProvider>);expect(s.getByText("شوفت محاضرات الأونلاين اللي فاتتك؟")).toBeTruthy();expect(s.queryByText("نمت وصحيت الساعة كام؟")).toBeNull()});
