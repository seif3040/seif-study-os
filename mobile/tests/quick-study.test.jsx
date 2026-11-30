import React from "react";
import {Alert} from "react-native";
import {render,fireEvent,waitFor,act,cleanup} from "@testing-library/react-native";
import {router} from "expo-router";
import {ThemeProvider} from "../hooks/use-theme";
import {WelcomeStudyStart} from "../components/WelcomeStudyStart";
import {rememberFocus} from "../lib/resume-focus";
const mockFocus=jest.fn(),mockVideo=jest.fn(),mockTimer=jest.fn(),mockInvalidate=jest.fn().mockResolvedValue(undefined);
const mockSession={id:50,subject:"arabic",videoUrl:"https://example.com/lesson",sourceMode:"external",timerRunning:false};
jest.mock("../lib/resume-focus",()=>({rememberFocus:jest.fn().mockResolvedValue({})}));
jest.mock("../lib/trpc",()=>({trpc:{
 planner:{list:{useQuery:()=>({data:{studySessions:[],slots:[{id:"slot-1",weekday:0,title:"عربي",subjectId:10,start:"12:00",end:"13:00"}],attendance:[]}})}},
 studyPlan:{list:{useQuery:()=>({data:{rows:[{subject:{id:10,title:"عربي"},lesson:null}]}})}},
 video:{open:{useQuery:()=>({data:[]})}},
 lessonSources:{list:{useQuery:()=>({data:[{id:30,active:true,delivery:"online",url:"https://example.com/lesson",subject:"عربي",role:"primary",teacherName:"المدرس"}]})}},
 useUtils:()=>({client:{pomodoro:{start:{mutate:mockFocus}},video:{start:{mutate:mockVideo},setExternalTimer:{mutate:mockTimer}}},pomodoro:{list:{invalidate:mockInvalidate}},video:{invalidate:mockInvalidate,current:{setData:jest.fn()}},analytics:{overview:{invalidate:mockInvalidate}},dashboard:{welcome:{invalidate:mockInvalidate},summary:{invalidate:mockInvalidate}},coins:{ledger:{invalidate:mockInvalidate}}})
}}));
beforeEach(()=>{jest.clearAllMocks();jest.useFakeTimers().setSystemTime(new Date("2026-11-29T12:00:00Z"));mockFocus.mockResolvedValue({id:60,subjectId:10});mockVideo.mockResolvedValue(mockSession);mockTimer.mockResolvedValue({session:{...mockSession,timerRunning:true}});jest.spyOn(Alert,"alert").mockImplementation(()=>{})});afterEach(()=>{cleanup();jest.useRealTimers();jest.restoreAllMocks()});
async function screen(){const s=render(<ThemeProvider><WelcomeStudyStart day="2026-11-29"/></ThemeProvider>);await s.findByText("ابدأ المذاكرة · عربي");return s}
test("focus only retains selected subject and resumes its existing timer",async()=>{const s=await screen();fireEvent.press(s.getByText("تركيز بس"));await waitFor(()=>expect(router.push).toHaveBeenCalledWith("/(tabs)/focus"));expect(mockFocus).toHaveBeenCalledWith({plannedMinutes:25,subjectId:10,elapsedMinutes:undefined});expect(rememberFocus).toHaveBeenCalledWith({id:60,subjectId:10});expect(mockVideo).not.toHaveBeenCalled()});
test("external source starts its server timer and opens native session",async()=>{const s=await screen();fireEvent.press(s.getByText("افتح المنصة وابدأ المؤقت"));await waitFor(()=>expect(mockTimer).toHaveBeenCalledWith({sessionId:50,running:true}));expect(mockVideo).toHaveBeenCalledWith({subject:"arabic",videoUrl:"https://example.com/lesson",lessonTitle:"عربي",requestedMode:"auto"});expect(router.push).toHaveBeenCalledWith({pathname:"/video",params:{subject:"arabic",resume:"1"}})});
test("retro start records the requested elapsed duration once",async()=>{const s=await screen();fireEvent.press(s.getByText("بدأت من شوية"));fireEvent.press(s.getByText("سجّل الوقت وكمّل"));await waitFor(()=>expect(mockTimer).toHaveBeenCalledWith({sessionId:50,running:true,elapsedMinutes:10}));expect(mockTimer).toHaveBeenCalledTimes(1)});
test("two taps do not create duplicate requests",async()=>{let resolve;mockVideo.mockImplementation(()=>new Promise(r=>resolve=r));const s=await screen();fireEvent.press(s.getByText("افتح المنصة وابدأ المؤقت"));fireEvent.press(s.getByText("افتح المنصة وابدأ المؤقت"));expect(mockVideo).toHaveBeenCalledTimes(1);await act(async()=>resolve(mockSession));});
test("another subject's running focus is not silently reassigned",async()=>{mockFocus.mockResolvedValue({id:99,subjectId:99});const s=await screen();fireEvent.press(s.getByText("تركيز بس"));await waitFor(()=>expect(Alert.alert).toHaveBeenCalled());expect(router.push).not.toHaveBeenCalled();expect(rememberFocus).not.toHaveBeenCalled()});
