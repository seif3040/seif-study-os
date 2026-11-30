import React from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import {StyleSheet} from "react-native";
import {render,fireEvent,waitFor,cleanup} from "@testing-library/react-native";
import {router} from "expo-router";
import {ThemeProvider} from "../hooks/use-theme";
import Welcome from "../app/(tabs)/index";
const mockRefresh=jest.fn(),mockSave=jest.fn(),mockInvalidate=jest.fn();
let mockRecap={},mockError=false;
const mockWeekly={cleared:0,lessons:[],tasks:[],improved:[],deferred:[],suggestions:[],picked:null,goal:null,recapGoal:null,choices:{subjects:[],homework:[]},week:"2026-11-28",effort:"normal",budget:0,pickingSaturday:false};
jest.mock("@expo/vector-icons",()=>({Ionicons:()=>null}));
jest.mock("../lib/trpc",()=>({trpc:{
 useUtils:()=>({invalidate:mockInvalidate}),
 dashboard:{welcome:{useQuery:()=>({data:mockRecap,isPending:false,isSuccess:!mockError,isError:mockError,error:mockError?Error("offline"):null,refetch:mockRefresh})},weeklyStudy:{useQuery:()=>({data:mockWeekly})},saveWeeklyStudy:{useMutation:()=>({mutate:mockSave,isPending:false})}},
 video:{open:{useQuery:()=>({data:[]})}},
 planner:{list:{useQuery:()=>({})}},studyPlan:{list:{useQuery:()=>({})}},lessonSources:{list:{useQuery:()=>({})}}
}}));
beforeEach(()=>{jest.clearAllMocks();mockError=false;mockRecap={};jest.useFakeTimers().setSystemTime(new Date("2026-11-29T12:00:00Z"))});
afterEach(()=>{cleanup();jest.useRealTimers()});
test("home presents daily recap, not lifetime coins, and opens today",async()=>{const s=render(<ThemeProvider><Welcome/></ThemeProvider>);await s.findByText("إنجازاتك النهارده");expect(s.queryByText("الرصيد الحالي")).toBeNull();fireEvent.press(s.getByText("افتح النهارده ←"));expect(router.push).toHaveBeenCalledWith("/(tabs)/today");fireEvent.press(s.getByRole("button",{name:"كل التحليلات"}));expect(router.push).toHaveBeenLastCalledWith("/insights");expect(s.getByText("مفيش وقت كفاية في الجدول لجلسة دلوقتي.")).toBeTruthy();expect(s.getByText("الدروس والمهام اللي تخلّصها، وتحسّن درجاتك، هيظهروا هنا.")).toBeTruthy()});
test("Friday presents weekly recap and next-week choices",async()=>{jest.setSystemTime(new Date("2026-11-27T12:00:00Z"));const s=render(<ThemeProvider><Welcome/></ThemeProvider>);await s.findByText("ملخص إنجازات الأسبوع اللي فات");expect(s.getByText("النهارده إجازة. استمتع بيومك يا سيف!")).toBeTruthy();fireEvent.press(s.getByText("خطط للأسبوع الجاي"));expect(router.push).toHaveBeenCalledWith("/sources")});
test("failed recap can be retried",async()=>{mockError=true;const s=render(<ThemeProvider><Welcome/></ThemeProvider>);await s.findByText("إعادة المحاولة");fireEvent.press(s.getByText("إعادة المحاولة"));expect(mockRefresh).toHaveBeenCalledTimes(1)});

test("graphite hero greeting stays readable after restoring the saved dark theme",async()=>{await AsyncStorage.setItem("seif-study-theme","graphite");const s=render(<ThemeProvider><Welcome/></ThemeProvider>);await waitFor(()=>expect(StyleSheet.flatten(s.getByText("مساء الخير يا سيف").props.style).color).toBe("#ffffff"));await AsyncStorage.clear()});
