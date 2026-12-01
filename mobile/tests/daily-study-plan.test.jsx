import React from "react";
import {render,fireEvent,waitFor} from "@testing-library/react-native";
import {ThemeProvider} from "../hooks/use-theme";
import {DailyStudyPlan} from "../components/DailyStudyPlan";
const mockApprove=jest.fn(),mockSkip=jest.fn(),mockInvalidate=jest.fn(()=>Promise.resolve()),mockRefetch=jest.fn(),mockPreview=jest.fn();
let mockAnswered=false,mockEligible=true,mockBacklog=true;
const data={day:"2026-12-01",available:180,subjects:[{id:5,title:"تاريخ",count:3}],suggestions:[{lessonId:11,subject:"تاريخ",title:"درس ١",start:900,end:960,reason:"متراكم"}]};
const mockUtils={planner:{list:{invalidate:mockInvalidate}}};
jest.mock("../lib/trpc",()=>({trpc:{useUtils:()=>mockUtils,planner:{
 list:{useQuery:()=>({data:{backlog:mockBacklog?[1]:[],assessments:{},dailyPrompt:mockAnswered?{day:"2026-12-01"}:undefined}})},
 previewDaily:{useQuery:(input,options)=>{mockPreview(input,options);return {data:input.budget===1440?{...data,suggestions:mockEligible?data.suggestions:[]}:data,isFetching:false,isError:false,refetch:mockRefetch}}},
 approveDaily:{useMutation:()=>({mutateAsync:mockApprove,isPending:false})},skipDaily:{useMutation:()=>({mutateAsync:mockSkip,isPending:false})}
}}}));
beforeEach(()=>{jest.clearAllMocks();mockAnswered=false;mockEligible=true;mockBacklog=true;mockApprove.mockResolvedValue({});mockSkip.mockResolvedValue({})});
const show=(automatic=false)=>render(<ThemeProvider><DailyStudyPlan day="2026-12-01" automatic={automatic}/></ThemeProvider>);
test("automatic plan stays hidden after today's answer",()=>{mockAnswered=true;const s=show(true);expect(s.queryByText("هتذاكر إيه من المتراكم النهارده؟")).toBeNull()});
test("automatic plan stays hidden without eligible backlog",()=>{mockEligible=false;const s=show(true);expect(s.queryByText("اعتمد خطة اليوم")).toBeNull()});
test("approval includes the displayed schedule snapshot and edited inputs",async()=>{const s=show();fireEvent.changeText(s.getByLabelText("عدد الدروس"),"3");fireEvent.press(s.getByText("اعتمد خطة اليوم"));await waitFor(()=>expect(mockInvalidate).toHaveBeenCalled());expect(mockApprove).toHaveBeenCalledWith({count:3,reserve:60,budget:120,subjectId:undefined,exclude:[],day:"2026-12-01",expected:[{lessonId:11,start:900,end:960}]})});
test("empty and invalid numeric values cannot approve the plan",()=>{const s=show();fireEvent.changeText(s.getByLabelText("دقائق للأكل والراحة"),"");fireEvent.press(s.getByText("اعتمد خطة اليوم"));expect(mockApprove).not.toHaveBeenCalled();fireEvent.changeText(s.getByLabelText("دقائق للأكل والراحة"),"60");fireEvent.changeText(s.getByLabelText("عدد الدروس"),"21");fireEvent.press(s.getByText("اعتمد خطة اليوم"));expect(mockApprove).not.toHaveBeenCalled()});
test("replacing a lesson is bounded and can be reset",()=>{const s=show();fireEvent.press(s.getByText("بدّل الاختيار"));expect(mockPreview).toHaveBeenLastCalledWith(expect.objectContaining({exclude:[11]}),expect.anything());fireEvent.press(s.getByText("رجّع الدروس المستبعدة"));expect(mockPreview).toHaveBeenLastCalledWith(expect.objectContaining({exclude:[]}),expect.anything())});
test("failed approval retains draft values and refetches the schedule",async()=>{mockApprove.mockRejectedValueOnce(Error("offline"));const s=show();fireEvent.changeText(s.getByLabelText("إجمالي دقائق المذاكرة"),"90");fireEvent.press(s.getByText("اعتمد خطة اليوم"));await s.findByRole("alert");expect(s.getByLabelText("إجمالي دقائق المذاكرة").props.value).toBe("90");expect(mockRefetch).toHaveBeenCalled();expect(mockInvalidate).not.toHaveBeenCalled()});
test("skip is explicit and cannot race a pending approval",async()=>{mockApprove.mockReturnValue(new Promise(()=>{}));const s=show();fireEvent.press(s.getByText("اعتمد خطة اليوم"));fireEvent.press(s.getByText("مش النهارده"));fireEvent.press(s.getByText("اعتمد خطة اليوم"));expect(mockApprove).toHaveBeenCalledTimes(1);expect(mockSkip).not.toHaveBeenCalled()});

test("cleared backlog cannot reopen a cached eligible suggestion",()=>{mockBacklog=false;const s=show(true);expect(s.queryByText("اعتمد خطة اليوم")).toBeNull()});
