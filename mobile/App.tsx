import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator, Alert, FlatList, KeyboardAvoidingView, Platform,
  Pressable, SafeAreaView, ScrollView, StatusBar, StyleSheet, Text,
  TextInput, View
} from "react-native";
import { StatusBar as ExpoStatusBar } from "expo-status-bar";
import type { Session, User } from "@supabase/supabase-js";
import { supabase } from "./lib/supabase";
import Svg, { Circle, Line, Path, Rect } from "react-native-svg";

type Subject = { id: string; name: string; is_compulsory?: boolean };
type Question = {
  id: string; topic: string | null; question_text: string;
  options: Record<string, string>; correct_option: string;
  explanation: string | null; exam_year: number | null;
  source_type?: string | null; source_label?: string | null;
};
type Tab = "Home" | "Practice" | "Progress" | "Novel" | "Plans";
type ExamSession = { id: string; score: number | null; total_questions: number; status: string; submitted_at: string | null; created_at: string };

const C = { bg:"#101914", panel:"#19251e", panel2:"#202f26", line:"#34463a", text:"#f1f5ed", muted:"#a8b7aa", green:"#a8c68d", greenDark:"#294333", gold:"#d8b779", danger:"#d88d7f" };

export default function App() {
  const [session,setSession] = useState<Session|null>(null);
  const [loading,setLoading] = useState(true);
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [fullName,setFullName] = useState("");
  const [signup,setSignup] = useState(false);
  const [busy,setBusy] = useState(false);
  const [tab,setTab] = useState<Tab>("Home");
  const [subjects,setSubjects] = useState<Subject[]>([]);
  const [selectedSubject,setSelectedSubject] = useState<Subject|null>(null);
  const [questions,setQuestions] = useState<Question[]>([]);
  const [questionIndex,setQuestionIndex] = useState(0);
  const [chosen,setChosen] = useState<string|null>(null);
  const [answers,setAnswers] = useState<Record<string,string>>({});
  const [examId,setExamId] = useState<string|null>(null);
  const [examBusy,setExamBusy] = useState(false);
  const [remainingSeconds,setRemainingSeconds] = useState(0);
  const [finishing,setFinishing] = useState(false);
  const [examDone,setExamDone] = useState(false);
  const [history,setHistory] = useState<ExamSession[]>([]);
  const [notice,setNotice] = useState("");

  useEffect(() => {
    if (!supabase) { setLoading(false); setNotice("Supabase configuration is missing."); return; }
    supabase.auth.getSession().then(({data}) => setSession(data.session));
    const {data:{subscription}} = supabase.auth.onAuthStateChange((_event,next) => setSession(next));
    setLoading(false);
    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (!session?.user || !supabase) return;
    loadDashboard();
  }, [session?.user?.id]);

  async function loadDashboard() {
    if (!supabase) return;
    const [s,h] = await Promise.all([
      supabase.from("subjects").select("id,name,is_compulsory").eq("is_active",true).order("name"),
      supabase.from("exam_sessions").select("id,score,total_questions,status,submitted_at,created_at").order("created_at",{ascending:false}).limit(20)
    ]);
    if (s.error) setNotice(s.error.message);
    else setSubjects((s.data ?? []) as Subject[]);
    if (!h.error) setHistory((h.data ?? []) as ExamSession[]);
  }

  async function authenticate() {
    if (!supabase) { Alert.alert("Connection missing","Add the mobile Supabase environment variables before signing in."); return; }
    if (!email.trim() || password.length < 6) { Alert.alert("Check your details","Enter a valid email and a password of at least 6 characters."); return; }
    setBusy(true);
    const result = signup
      ? await supabase.auth.signUp({email:email.trim(),password,options:{data:{full_name:fullName.trim()}}})
      : await supabase.auth.signInWithPassword({email:email.trim(),password});
    setBusy(false);
    if (result.error) Alert.alert("Account error",result.error.message);
    else if (signup && !result.data.session) Alert.alert("Check your email","Your account was created. Follow the confirmation email if email confirmation is enabled.");
  }

  async function startPractice(subject: Subject) {
    if (!supabase) return;
    setExamBusy(true); setNotice("");
    const {data,error} = await supabase.from("questions")
      .select("id,topic,question_text,options,correct_option,explanation,exam_year,source_type,source_label")
      .eq("subject_id",subject.id).eq("is_published",true).order("created_at").limit(30);
    if (error) { setExamBusy(false); Alert.alert("Could not load questions",error.message); return; }
    const qs = (data ?? []) as Question[];
    if (!qs.length) { setExamBusy(false); Alert.alert("No questions yet","There are no published questions for this subject yet."); return; }
    const started = await supabase.from("exam_sessions").insert({
      user_id:session?.user.id, mode:"practice", status:"in_progress",
      subject_ids:[subject.id], total_questions:qs.length, correct_answers:0
    }).select("id").single();
    if (started.error) { setExamBusy(false); Alert.alert("Could not start practice",started.error.message); return; }
    setSelectedSubject(subject); setQuestions(qs); setQuestionIndex(0);
    setAnswers({}); setChosen(null); setExamId(started.data.id); setExamDone(false); setFinishing(false); setRemainingSeconds(qs.length * 60);
    setTab("Practice"); setExamBusy(false);
  }

  const current = questions[questionIndex];
  const options = useMemo(() => current ? Object.entries(current.options ?? {}).sort(([a],[b]) => a.localeCompare(b)) : [], [current]);

  async function submitExam(finalAnswers: Record<string,string>) {
    if (!examId || !supabase || finishing) return;
    setFinishing(true);
    const correct = questions.filter(q => finalAnswers[q.id] === q.correct_option).length;
    const rows = questions.filter(q => finalAnswers[q.id]).map(q => ({
      session_id:examId, question_id:q.id, selected_option:finalAnswers[q.id], is_correct:finalAnswers[q.id] === q.correct_option
    }));
    const answerInsert = rows.length ? await supabase.from("exam_answers").insert(rows) : {error:null};
    const update = await supabase.from("exam_sessions").update({
      status:"submitted", correct_answers:correct, score:Math.round(correct/questions.length*100),
      submitted_at:new Date().toISOString()
    }).eq("id",examId);
    if (answerInsert.error || update.error) {
      Alert.alert("Progress could not be saved",answerInsert.error?.message ?? update.error?.message ?? "Please try again.");
    }
    setExamDone(true);
    setFinishing(false);
    await loadDashboard();
  }

  async function saveAnswer() {
    if (!current || !chosen || !examId || !supabase || finishing) return;
    const next = {...answers,[current.id]:chosen};
    setAnswers(next);
    if (questionIndex < questions.length - 1) {
      setQuestionIndex(questionIndex+1);
      setChosen(next[questions[questionIndex+1]?.id] ?? null);
      return;
    }
    await submitExam(next);
  }

  async function leavePractice() {
    if (examId && supabase && !examDone) {
      await supabase.from("exam_sessions").update({status:"abandoned"}).eq("id",examId);
    }
    setQuestions([]); setExamId(null); setExamDone(false); setRemainingSeconds(0); setFinishing(false); setTab("Home");
  }

  if (loading) return <SafeAreaView style={styles.center}><ActivityIndicator color={C.green}/></SafeAreaView>;
  if (!session) return <SafeAreaView style={styles.safe}>
    <ExpoStatusBar style="light"/>
    <KeyboardAvoidingView behavior={Platform.OS==="ios"?"padding":undefined} style={styles.authWrap}>
      <View style={styles.logo}><Text style={styles.logoText}>3F</Text></View>
      <Text style={styles.kicker}>JAMB PREPARATION PLATFORM</Text>
      <Text style={styles.heading}>Your next level{ "\n" }starts here.</Text>
      <Text style={styles.sub}>Practise with purpose. Build confidence one question at a time.</Text>
      <View style={styles.card}>
        <Text style={styles.cardTitle}>{signup?"Create student account":"Welcome back"}</Text>
        {signup && <TextInput value={fullName} onChangeText={setFullName} placeholder="Full name" placeholderTextColor={C.muted} style={styles.input}/>}
        <TextInput value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" placeholder="Email address" placeholderTextColor={C.muted} style={styles.input}/>
        <TextInput value={password} onChangeText={setPassword} secureTextEntry placeholder="Password (at least 6 characters)" placeholderTextColor={C.muted} style={styles.input}/>
        <Action title={busy?"Please wait…":signup?"Create account":"Sign in"} onPress={authenticate} disabled={busy}/>
        <Pressable onPress={()=>setSignup(!signup)} style={styles.switch}><Text style={styles.link}>{signup?"Already registered? Sign in":"New student? Create an account"}</Text></Pressable>
      </View>
      <Text style={styles.foot}>Your account is managed securely by 3FOURTH.</Text>
    </KeyboardAvoidingView>
  </SafeAreaView>;

  return <SafeAreaView style={styles.safe}>
    <ExpoStatusBar style="light"/>
    <View style={styles.topbar}><View><Text style={styles.brand}>3FOURTH</Text><Text style={styles.topSub}>STUDY WITH PURPOSE</Text></View><Pressable onPress={()=>supabase?.auth.signOut()}><Text style={styles.link}>Sign out</Text></Pressable></View>
    <ScrollView contentContainerStyle={styles.content}>
      {tab==="Home" && <View>
        <Text style={styles.kicker}>YOUR PREPARATION, YOUR PACE</Text>
        <Text style={styles.headingSmall}>Welcome back{session.user.user_metadata?.full_name ? ", "+session.user.user_metadata.full_name.split(" ")[0] : ""}.</Text>
        <Text style={styles.sub}>Every focused session brings you closer to your goal.</Text>
        <View style={styles.welcomeArt}>
          <StudentsIllustration />
          <Text style={styles.artTitle}>Learn together. Grow together.</Text>
          <Text style={styles.artSub}>A friendly place for curious minds.</Text>
        </View>
        <Section title="Choose a subject" note="Select a subject to begin practice."/>
        {subjects.map(s=><Pressable key={s.id} style={styles.subjectRow} onPress={()=>startPractice(s)}><View style={styles.subjectIcon}><Text style={styles.subjectInitial}>{s.name.slice(0,1)}</Text></View><View style={{flex:1}}><Text style={styles.rowTitle}>{s.name}</Text><Text style={styles.rowSub}>{s.is_compulsory?"Compulsory JAMB subject":"JAMB subject"}</Text></View><Text style={styles.chevron}>›</Text></Pressable>)}
        <Action title="Open novel reading room" onPress={()=>setTab("Novel")} secondary/>
        {notice ? <Text style={styles.notice}>{notice}</Text> : null}
      </View>}

      {tab==="Practice" && <View>
        <Text style={styles.kicker}>SUBJECT PRACTICE</Text>
        {!questions.length ? <Text style={styles.sub}>Choose a subject from Home to begin.</Text> : examDone ? <View style={styles.card}>
          <Text style={styles.kicker}>PRACTICE COMPLETE</Text>
          <Text style={styles.headingSmall}>{questions.filter(q=>answers[q.id]===q.correct_option).length} / {questions.length} correct</Text>
          <Text style={styles.sub}>Your score has been saved to your progress where database permissions allow.</Text>
          {questions.map((q,i)=><View key={q.id} style={styles.reviewRow}><Text style={styles.rowTitle}>{i+1}. {q.question_text}</Text><Text style={styles.rowSub}>Correct answer: {q.correct_option} · Your answer: {answers[q.id] ?? "Skipped"}</Text>{q.explanation?<Text style={styles.explanation}>{q.explanation}</Text>:null}</View>)}
          <Action title="Back to home" onPress={leavePractice}/>
        </View> : current ? <View>
          <View style={styles.questionHeader}><Text style={styles.kicker}>{selectedSubject?.name} · {current.topic ?? "Practice"}</Text><Text style={styles.rowSub}>{questionIndex+1} of {questions.length} · {Math.floor(remainingSeconds/60)}:{String(remainingSeconds%60).padStart(2,"0")} left</Text></View>
          <View style={styles.progressTrack}><View style={[styles.progressFill,{width:((questionIndex+1)/questions.length*100)+"%"}]}/></View>
          <View style={styles.card}>
            <Text style={styles.question}>{current.question_text}</Text>
            {options.map(([key,value])=><Pressable key={key} onPress={()=>setChosen(key)} style={[styles.option,chosen===key&&styles.optionSelected]}><Text style={styles.optionLetter}>{key}</Text><Text style={styles.optionText}>{value}</Text></Pressable>)}
            <Action title={questionIndex===questions.length-1?"Finish practice":"Save and continue"} onPress={saveAnswer} disabled={!chosen}/>
          </View>
          <Pressable onPress={leavePractice} style={styles.switch}><Text style={styles.link}>Exit practice</Text></Pressable>
        </View> : <ActivityIndicator color={C.green}/>}
      </View>}

      {tab==="Progress" && <View>
        <Text style={styles.kicker}>YOUR LEARNING RECORD</Text><Text style={styles.headingSmall}>Progress</Text>
        <Text style={styles.sub}>Completed practice sessions saved to your account.</Text>
        {history.filter(x=>x.status==="submitted").length===0?<View style={styles.card}><Text style={styles.rowTitle}>No completed sessions yet</Text><Text style={styles.rowSub}>Complete a practice session and your results will appear here.</Text></View>:history.filter(x=>x.status==="submitted").map(x=><View key={x.id} style={styles.historyRow}><View style={{flex:1}}><Text style={styles.rowTitle}>{x.total_questions} questions</Text><Text style={styles.rowSub}>{new Date(x.submitted_at ?? x.created_at).toLocaleDateString()}</Text></View><Text style={styles.score}>{x.score ?? 0}%</Text></View>)}
      </View>}

      {tab==="Plans" && <View>
        <Text style={styles.kicker}>STUDENT ACCESS</Text><Text style={styles.headingSmall}>Choose your plan</Text>
        <Text style={styles.sub}>The planned starter allowance is 30 questions. Account-based usage tracking and paid access still need to be connected and tested.</Text>
        <View style={styles.card}><Text style={styles.rowTitle}>Free access</Text><Text style={styles.headingSmall}>30 questions</Text><Text style={styles.rowSub}>Planned allowance; not enforced in this build yet.</Text></View>
        <View style={styles.card}><Text style={styles.rowTitle}>8-day access</Text><Text style={styles.headingSmall}>₦500</Text><Text style={styles.rowSub}>Subscription plan discussed for 3FOURTH.</Text></View>
        <View style={styles.card}><Text style={styles.rowTitle}>30-day access</Text><Text style={styles.headingSmall}>₦2,000</Text><Text style={styles.rowSub}>Subscription plan discussed for 3FOURTH.</Text></View>
        <View style={styles.card}><Text style={styles.rowTitle}>365-day access</Text><Text style={styles.headingSmall}>₦8,000</Text><Text style={styles.rowSub}>Subscription plan discussed for 3FOURTH.</Text></View>
        <View style={styles.notice}><Text style={{color:C.gold,lineHeight:19}}>Payments are not active yet. No payment will be collected or access granted from this screen until a verified payment provider and server-side confirmation are configured.</Text></View>
      </View>}

      {tab==="Novel" && <View>
        <Text style={styles.kicker}>3FOURTH READING ROOM</Text><Text style={styles.headingSmall}>Wounds to Wings</Text>
        <Text style={styles.sub}>A Journey of Reclamation and Rise · 2027 UTME reading room</Text>
        <View style={styles.card}><Text style={styles.rowTitle}>Read and revise</Text><Text style={styles.explanation}>Use the official JAMB notice and approved reading copy for the complete text. The independent revision guide is for study support and is not the full novel.</Text>
          <Action title="Open JAMB official notice" onPress={()=>Alert.alert("Open official notice","Visit https://www.jamb.gov.ng/uploads/news/4e9e0d7e-3c1c-48ad-8c50-36264d9670b0.pdf")} secondary/>
          <Action title="Open chapter study guide" onPress={()=>Alert.alert("Study guide","Visit https://varsity.ng/wounds-to-wings-study-guide-pdf/")} secondary/>
        </View>
      </View>}
    </ScrollView>
    <View style={styles.tabs}>{(["Home","Practice","Progress","Novel","Plans"] as Tab[]).map(t=><Pressable key={t} onPress={()=>setTab(t)} style={styles.tab}><Text style={[styles.tabText,tab===t&&styles.tabActive]}>{t}</Text></Pressable>)}</View>
  </SafeAreaView>;
}

function StudentsIllustration() {
  return <Svg width="100%" height={150} viewBox="0 0 320 160">
    <Circle cx="160" cy="82" r="75" fill="#385342" opacity="0.65"/>
    <Path d="M45 135 Q58 112 86 110 Q113 112 126 145 L126 153 L43 153Z" fill="#d4a66f"/>
    <Path d="M190 145 Q203 110 232 108 Q264 111 278 153 L190 153Z" fill="#8fae82"/>
    <Circle cx="86" cy="58" r="27" fill="#9b6245"/>
    <Path d="M60 55 Q57 22 86 25 Q112 24 113 54 Q100 38 85 42 Q72 39 60 55Z" fill="#25231e"/>
    <Circle cx="77" cy="59" r="2.5" fill="#201b18"/><Circle cx="96" cy="59" r="2.5" fill="#201b18"/>
    <Path d="M76 72 Q86 84 98 71" stroke="#4c2a22" strokeWidth="3" fill="none" strokeLinecap="round"/>
    <Circle cx="232" cy="57" r="27" fill="#75452f"/>
    <Path d="M206 53 Q206 26 232 27 Q259 27 259 55 Q248 40 232 41 Q217 40 206 53Z" fill="#171b19"/>
    <Circle cx="223" cy="58" r="2.5" fill="#1b1715"/><Circle cx="242" cy="58" r="2.5" fill="#1b1715"/>
    <Path d="M220 71 Q232 85 245 70" stroke="#3d211c" strokeWidth="3" fill="none" strokeLinecap="round"/>
    <Path d="M62 111 Q86 91 111 111 L126 153 L46 153Z" fill="#c58b55"/>
    <Path d="M208 109 Q232 91 256 110 L278 153 L190 153Z" fill="#9dbb8e"/>
    <Rect x="54" y="105" width="43" height="32" rx="4" fill="#f0dfb5" stroke="#b99763" strokeWidth="2" transform="rotate(-10 75 121)"/>
    <Line x1="75" y1="109" x2="78" y2="135" stroke="#b99763" strokeWidth="1.5"/>
    <Rect x="228" y="105" width="43" height="32" rx="4" fill="#e8d5a8" stroke="#b99763" strokeWidth="2" transform="rotate(9 249 121)"/>
    <Line x1="249" y1="108" x2="246" y2="135" stroke="#b99763" strokeWidth="1.5"/>
    <Path d="M118 83 Q130 68 139 80 M181 80 Q191 67 202 81" stroke="#e6d4a9" strokeWidth="3" fill="none" strokeLinecap="round"/>
    <Path d="M145 31 Q160 17 175 31" stroke="#d8b779" strokeWidth="3" fill="none" strokeLinecap="round"/>
  </Svg>;
}

function Section({title,note}:{title:string;note:string}) { return <View style={styles.section}><Text style={styles.sectionTitle}>{title}</Text><Text style={styles.rowSub}>{note}</Text></View>; }
function Action({title,onPress,secondary,disabled}:{title:string;onPress:()=>void;secondary?:boolean;disabled?:boolean}) {
  return <Pressable disabled={disabled} onPress={onPress} style={[styles.action,secondary&&styles.actionSecondary,disabled&&{opacity:0.45}]}><Text style={[styles.actionText,secondary&&styles.actionTextSecondary]}>{title}</Text></Pressable>;
}

const styles = StyleSheet.create({
 safe:{flex:1,backgroundColor:C.bg},center:{flex:1,backgroundColor:C.bg,alignItems:"center",justifyContent:"center"},
 authWrap:{flex:1,justifyContent:"center",padding:24},logo:{width:54,height:54,borderRadius:16,backgroundColor:C.greenDark,alignItems:"center",justifyContent:"center",marginBottom:22},logoText:{fontSize:22,fontWeight:"900",color:C.green},
 kicker:{fontSize:10,fontWeight:"800",letterSpacing:2,color:C.green,marginBottom:10},heading:{fontSize:38,fontWeight:"900",lineHeight:44,color:C.text,marginBottom:12},headingSmall:{fontSize:27,fontWeight:"800",color:C.text,marginBottom:8},sub:{fontSize:14,lineHeight:22,color:C.muted,marginBottom:22},
 card:{backgroundColor:C.panel,borderColor:C.line,borderWidth:1,borderRadius:18,padding:18,marginTop:14},cardTitle:{fontSize:20,fontWeight:"800",color:C.text,marginBottom:14},input:{backgroundColor:C.bg,borderColor:C.line,borderWidth:1,borderRadius:10,color:C.text,padding:14,marginBottom:12,minHeight:50},
 action:{backgroundColor:C.green,borderRadius:11,padding:15,alignItems:"center",justifyContent:"center",minHeight:50,marginTop:12},actionText:{color:"#142019",fontWeight:"800",fontSize:14},actionSecondary:{backgroundColor:C.panel2,borderWidth:1,borderColor:C.line},actionTextSecondary:{color:C.text},
 switch:{alignItems:"center",padding:16},link:{color:C.green,fontWeight:"700"},foot:{color:C.muted,fontSize:11,textAlign:"center",marginTop:22},
 topbar:{height:68,borderBottomWidth:1,borderBottomColor:C.line,paddingHorizontal:20,flexDirection:"row",alignItems:"center",justifyContent:"space-between"},brand:{color:C.text,fontSize:16,fontWeight:"900",letterSpacing:3},topSub:{color:C.muted,fontSize:8,letterSpacing:1.5,marginTop:3},
 content:{padding:20,paddingBottom:30},welcomeArt:{backgroundColor:C.greenDark,borderRadius:18,padding:20,marginVertical:12,borderWidth:1,borderColor:"#48634d"},artEmoji:{fontSize:30,marginBottom:14},artTitle:{color:C.text,fontSize:19,fontWeight:"800"},artSub:{color:"#d2ddce",fontSize:12,marginTop:5},
 section:{marginTop:18,marginBottom:10},sectionTitle:{color:C.text,fontSize:18,fontWeight:"800",marginBottom:4},subjectRow:{backgroundColor:C.panel,borderWidth:1,borderColor:C.line,borderRadius:13,padding:12,marginBottom:8,flexDirection:"row",alignItems:"center",gap:12},subjectIcon:{width:40,height:40,borderRadius:12,backgroundColor:C.greenDark,alignItems:"center",justifyContent:"center"},subjectInitial:{fontSize:17,fontWeight:"900",color:C.green},rowTitle:{color:C.text,fontSize:14,fontWeight:"700"},rowSub:{color:C.muted,fontSize:11,marginTop:4},chevron:{fontSize:24,color:C.green,paddingHorizontal:6},
 questionHeader:{flexDirection:"row",justifyContent:"space-between",alignItems:"center",marginTop:10},progressTrack:{height:5,backgroundColor:C.line,borderRadius:5,overflow:"hidden",marginVertical:12},progressFill:{height:5,backgroundColor:C.green},question:{fontSize:19,lineHeight:28,color:C.text,fontWeight:"700",marginBottom:16},option:{borderWidth:1,borderColor:C.line,borderRadius:12,padding:13,marginBottom:9,flexDirection:"row",alignItems:"center",gap:12,backgroundColor:C.bg},optionSelected:{borderColor:C.green,backgroundColor:C.greenDark},optionLetter:{color:C.green,fontWeight:"900",width:25},optionText:{color:C.text,fontSize:14,flex:1},reviewRow:{borderTopWidth:1,borderTopColor:C.line,paddingTop:14,marginTop:14},explanation:{color:C.muted,fontSize:12,lineHeight:19,marginTop:8},historyRow:{flexDirection:"row",alignItems:"center",padding:16,borderWidth:1,borderColor:C.line,borderRadius:12,marginTop:10,backgroundColor:C.panel},score:{fontSize:22,fontWeight:"900",color:C.green},notice:{color:C.gold,marginTop:12,fontSize:12},
 tabs:{height:66,borderTopWidth:1,borderTopColor:C.line,backgroundColor:C.panel,flexDirection:"row",alignItems:"center",justifyContent:"space-around"},tab:{flex:1,alignItems:"center",justifyContent:"center",minHeight:50},tabText:{color:C.muted,fontSize:11,fontWeight:"700"},tabActive:{color:C.green}
});
