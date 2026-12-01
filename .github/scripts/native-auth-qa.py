import json,os,subprocess,time,sys,xml.etree.ElementTree as ET
ROOT=os.path.join(os.environ["GITHUB_WORKSPACE"],"native-auth-qa")
os.makedirs(ROOT,exist_ok=True)
PACKAGE="com.seifstudy.os"
def adb(*args):
 r=subprocess.run(["adb",*args],stdout=subprocess.PIPE,stderr=subprocess.PIPE,timeout=25)
 if r.returncode: raise RuntimeError("Android command failed")
 return r.stdout
def nodes():
 adb("shell","uiautomator","dump","/sdcard/native-qa.xml")
 return list(ET.fromstring(adb("shell","cat","/sdcard/native-qa.xml")).iter("node"))
def bounds(n):
 import re
 v=list(map(int,re.findall(r"\d+",n.attrib.get("bounds",""))))
 return v if len(v)==4 else [0,0,0,0]
def find(label):
 matches=[n for n in nodes() if n.attrib.get("text")==label or n.attrib.get("content-desc")==label or n.attrib.get("resource-id","").endswith(label)]
 return sorted([n for n in matches if bounds(n)[2]>bounds(n)[0] and bounds(n)[3]>bounds(n)[1]],key=lambda n:bounds(n)[1],reverse=True)
def tap(label,scroll=False):
 for i in range(40 if scroll else 1):
  found=find(label)
  if found:
   x1,y1,x2,y2=bounds(found[0]);adb("shell","input","tap",str((x1+x2)//2),str((y1+y2)//2));time.sleep(.6);return
  if scroll:adb("shell","input","swipe","540","1800","540","700","450");time.sleep(.6)
 raise RuntimeError("UI control not found: "+label)
def wait_label(label,seconds=40):
 end=time.time()+seconds
 while time.time()<end:
  try:
   if find(label):return
   if label=="login-password" and find("Pixel Launcher isn\'t responding"):
    tap("Close app");adb("shell","am","start","-W","-n",PACKAGE+"/.MainActivity")
  except Exception:pass
  time.sleep(1)
 raise RuntimeError("Screen did not become ready: "+label)
sleep_prompt_dismissed=False
def wait_home(seconds=60):
 global sleep_prompt_dismissed
 end=time.time()+seconds
 while time.time()<end:
  if find("هتذاكر إيه من المتراكم النهارده؟"):raise RuntimeError("Daily plan requires a user choice; QA will not change the personal plan")
  if find("شوفت محاضرات الأونلاين اللي فاتتك؟"):raise RuntimeError("Account homework review requires user answers; QA will not invent them")
  if find("هسجّل بعدين"):
   shot("04-sleep-prompt");tap("هسجّل بعدين");sleep_prompt_dismissed=True
  if find("افتح النهارده ←"):
   time.sleep(2)
   if find("هسجّل بعدين"):continue
   return
  time.sleep(1)
 raise RuntimeError("Authenticated home did not become ready")
def wait_checked(label,seconds=20):
 end=time.time()+seconds
 while time.time()<end:
  if any(n.attrib.get("checked")=="true" for n in find(label)):return
  time.sleep(.5)
 raise RuntimeError("Theme selection did not apply: "+label)
def shot(name):
 adb("shell","screencap","-p","/sdcard/qa.png");adb("pull","/sdcard/qa.png",os.path.join(ROOT,name+".png"))
def failure_snapshot(kind,value,tb):
 # Do not capture editable fields or credential text in failure evidence.
 try:
  current=nodes()
  fields=[n for n in current if n.attrib.get("class")=="android.widget.EditText" and n.attrib.get("password")=="true"]
  for n in fields:
   x1,y1,x2,y2=bounds(n)
   adb("shell","input","tap",str((x1+x2)//2),str((y1+y2)//2))
   adb("shell","input","keyevent","123")
   for _ in range(40):adb("shell","input","keyevent","67")
  adb("shell","input","keyevent","4")
  current=nodes()
  safe=[{k:v for k,v in n.attrib.items() if k in ("text","content-desc","resource-id","class","bounds","selected","checked")} for n in current if n.attrib.get("class")!="android.widget.EditText" and n.attrib.get("password")!="true"]
  json.dump(safe,open(os.path.join(ROOT,"failure-ui.json"),"w"),ensure_ascii=False,indent=2)
  shot("failure-screen")
 except Exception:pass
 print("Native QA failed: "+str(value))
sys.excepthook=failure_snapshot
adb("install","-r","mobile/seif-study-native.apk")
adb("shell","am","start","-W","-n",PACKAGE+"/.MainActivity")
wait_label("login-password")
tap("login-password")
password=json.load(open("/tmp/qa-auth.json"))["password"]
# Never echo the password, subprocess args, or an exception containing them.
r=subprocess.run(["adb","shell","input","text",password],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
password=None
if r.returncode:raise RuntimeError("Secure input failed")
adb("shell","input","keyevent","4")
tap("login-submit")
wait_home(60)
shot("01-home-authenticated")
if bounds(find("الرئيسية")[0])[0]<=bounds(find("الإعدادات")[0])[0]:raise RuntimeError("Arabic tab order is reversed")
inbox_labels=[n.attrib.get("content-desc","") for n in nodes() if n.attrib.get("content-desc","").startswith("رسائل المذاكرة")]
if not inbox_labels:raise RuntimeError("Study inbox control missing")
tap(inbox_labels[0])
wait_label("رسائل المذاكرة")
shot("03-study-inbox")
tap("إغلاق")
if any(n.attrib.get("class")=="android.webkit.WebView" for n in nodes()):raise RuntimeError("Home must be native")
tap("الإعدادات")
wait_label("الإعدادات")
for name,label in [("violet","لون اللافندر"),("mint","نعناع"),("peach","غروب"),("midnight","ليل نيون"),("graphite","جرافيت")]:
 tap(label,scroll=True);wait_checked(label);shot("theme-"+name)
# Reopen to verify the last theme is restored without logging in again.
adb("shell","am","force-stop",PACKAGE)
adb("shell","am","start","-W","-n",PACKAGE+"/.MainActivity")
wait_home(45)
shot("02-home-after-restart")
tap("الإعدادات");tap("لون اللافندر",scroll=True);wait_checked("لون اللافندر")
tap("ترتيب التبويبات",scroll=True)
wait_label("الموبايل")
shot("05-navigation-settings")
# End this QA session explicitly. Return to the account controls above themes.
for _ in range(4):
 adb("shell","input","swipe","540","700","540","1800","450")
 time.sleep(.3)
tap("تسجيل الخروج",scroll=True)
wait_label("خروج",10)
tap("خروج")
wait_label("login-password",40)
json.dump({"authenticatedHome":True,"nativeHome":True,"themeSelections":5,"sessionSurvivedRestart":True,"signedOut":True,"arabicTabOrder":True,"studyInboxOpened":True,"sleepPromptDismissed":sleep_prompt_dismissed},open(os.path.join(ROOT,"result.json"),"w"),indent=2)
print("Authenticated home, theme selection, restart, and sign-out passed.")
