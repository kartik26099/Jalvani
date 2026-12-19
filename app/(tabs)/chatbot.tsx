import {ui,teal,ink,muted,line} from '@/hooks/Design';
import { API, withWater, useWater } from '@/hooks/Water';
import React, { useState, useRef, useEffect } from 'react';
import { View, Text, useWindowDimensions, ScrollView, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Sparkles, ArrowUp, Bot, User, ArrowUpRight, Droplets, Sprout, CloudRain, ChartSpline, Bell, Leaf } from 'lucide-react-native';

interface Message {
  id: string;
  text: string;
  sender: 'user' | 'bot';
  timestamp: Date;
}

export default withWater(ChatbotScreen);

function ChatbotScreen() {
  const {data} = useWater();
  return <Conversation key={data.label + data.source + data.area} />;
}

function Conversation() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [error, setError] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const scrollViewRef = useRef<ScrollView>(null);

  const narrow = useWindowDimensions().width < 680;
  const quickActions = [
    ['Current water levels',Droplets],
    ['Explain the groundwater trend',ChartSpline],
    ['How should I plan irrigation?',Sprout],
    ['Rainfall forecast',CloudRain],
    ['How can I save water this week?',Leaf],
    ['How do alert thresholds work?',Bell],
  ] as const;

  const {data} = useWater();
  const sendMessage = async (question = inputText.trim()) => {
    if (!question || isTyping) return;
    setMessages(prev => [...prev, {id: String(Date.now()), text: question, sender:'user', timestamp:new Date()}]);
    setInputText('');
    setIsTyping(true);
    setError('');
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);

    try {
      const result = await fetch(API + '/api/query', {
        method:'POST', headers:{'Content-Type':'application/json'}, signal:controller.signal,
        body:JSON.stringify({district:data.district, area:data.area, history, archive:data.source === 'Historical CSV', question}),
      });
      const payload = await result.json();
      if (!result.ok || !payload.answer) {
        setError(payload.error || 'Gemini is unavailable. Please retry.');
        return;
      }
      const text = payload.answer;
      setHistory(prev => [...prev.slice(-2), question, text.slice(0, 1200)]);
      setMessages(prev => [...prev, {id:String(Date.now()+1), text, sender:'bot', timestamp:new Date()}]);
    } catch {
      setError('Could not reach Gemini. Check the Flask server and retry.');
    } finally {
      clearTimeout(timeout);
      setIsTyping(false);
    }
  };

  useEffect(() => {
    scrollViewRef.current?.scrollToEnd({ animated: true });
  }, [messages, error, isTyping]);

  return <SafeAreaView edges={[]} style={ui.page}>
    <KeyboardAvoidingView style={{flex:1,alignSelf:'center',width:'100%',maxWidth:900,paddingHorizontal:narrow?14:26}}
      behavior={Platform.OS==='ios'?'padding':'height'}>
      <View style={[ui.spread,{paddingVertical:18,borderBottomWidth:1,borderColor:line}]}>
        <View style={{flex:1,gap:5}}>
          <Text style={ui.title}>Water assistant</Text>
          <Text style={ui.text}>{data.label} · {data.source}</Text>
        </View>
        {!!messages.length&&<TouchableOpacity disabled={isTyping} onPress={()=>{setMessages([]);setHistory([]);setError('');}}>
          <Text style={ui.link}>New chat</Text>
        </TouchableOpacity>}
      </View>
      <ScrollView ref={scrollViewRef} keyboardShouldPersistTaps="handled" style={{flex:1}}
        contentContainerStyle={{flexGrow:1,paddingVertical:20,gap:18,justifyContent:messages.length?'flex-start':'center'}}>
        {!messages.length&&<View style={{alignItems:'center',gap:narrow?14:20}}>
          <View style={{padding:16,borderRadius:23,backgroundColor:'#d5f1eb'}}><Sparkles size={32} color={teal}/></View>
          <Text style={{fontWeight:'700',letterSpacing:-1,fontSize:narrow?26:36,textAlign:'center',color:ink}}>Ask about water in {data.label}</Text>
          <Text style={[ui.text,{textAlign:'center',maxWidth:510}]}>Get suggestions from Gemini using local readings and weather. Include your crop or water use for more specific advice.</Text>
          <View style={{flexDirection:'row',flexWrap:'wrap',gap:12,width:'100%',maxWidth:670,marginTop:8}}>
            {quickActions.map(([action,Icon])=><TouchableOpacity key={action} onPress={()=>sendMessage(action)}
              style={[ui.card,ui.row,{flexGrow:1,flexBasis:narrow?'100%':'45%',borderRadius:16,padding:narrow?14:19}]}>
              <Icon size={19} color={teal}/><Text style={{color:ink,fontWeight:'600',flex:1}}>{action}</Text>
              <ArrowUpRight size={16} color={muted}/>
            </TouchableOpacity>)}
          </View>
        </View>}
        {messages.map(message=>{
          const user=message.sender==='user';
          const Icon=user?User:Bot;
          return <View key={message.id} style={{alignSelf:user?'flex-end':'flex-start',maxWidth:'90%',gap:7}}>
            <View style={ui.row}>
              <Icon size={16} color={teal}/>
              <Text style={ui.link}>{user?'You':'Gemini'}</Text>
              <Text style={{fontSize:12,color:muted}}>{message.timestamp.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'})}</Text>
            </View>
            <View style={[ui.card,{backgroundColor:user?teal:'white',padding:16,borderColor:user?teal:line}]}>
              <Text selectable style={{color:user?'white':ink,fontSize:15,lineHeight:24}}>{message.text}</Text>
            </View>
          </View>;
        })}
        {!!error&&<View style={ui.card}>
          <Text accessibilityRole="alert" style={{color:'#991b1b'}}>{error}</Text>
          <TouchableOpacity onPress={()=>sendMessage(messages[messages.length-1].text)}><Text style={[ui.link,{marginTop:12}]}>Retry</Text></TouchableOpacity>
        </View>}
        {isTyping&&<Text style={ui.text}>Checking local data…</Text>}
      </ScrollView>
      {!!messages.length && !isTyping && <View style={{height:51}}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {quickActions.map(([action,Icon]) => <TouchableOpacity key={action} onPress={()=>sendMessage(action)}
            style={[ui.row,{borderRadius:18,backgroundColor:'white',borderWidth:1,borderColor:line,paddingHorizontal:12,marginRight:8,height:38}]}>
            <Icon size={15} color={teal}/><Text style={{fontSize:13,color:ink}}>{action}</Text>
          </TouchableOpacity>)}
        </ScrollView>
      </View>}
      <View style={[ui.card,ui.row,{padding:10,paddingLeft:18,marginBottom:18}]}>
        <TextInput style={{flex:1,minWidth:0,fontSize:16,color:ink,paddingVertical:10}}
          value={inputText} onChangeText={setInputText} placeholder="Ask a water question…" placeholderTextColor={muted}
          onSubmitEditing={()=>sendMessage()} maxLength={500}/>
        <TouchableOpacity accessibilityLabel="Send message" onPress={()=>sendMessage()} disabled={!inputText.trim()||isTyping}
          style={{padding:11,borderRadius:14,backgroundColor:!inputText.trim()||isTyping?'#b0c8c9':teal}}>
          <ArrowUp size={20} color="white"/>
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
