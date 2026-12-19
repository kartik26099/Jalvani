import {Banner,ui,teal,ink,muted,line} from '@/hooks/Design';
import {CalendarDays, Waves} from 'lucide-react-native';
import React, { useState } from 'react';
import { useWindowDimensions, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { API, useWater, withWater } from '@/hooks/Water';

export default withWater(Reading);

function Reading() {
  const { data } = useWater();
  return <Lookup key={[data.district, data.area].join('/')} />;
}

function indiaDate(days: number) {
  return new Date(Date.now() + 330 * 60000 + days * 86400000).toISOString().slice(0,10);
}

function Lookup() {
  const narrow = useWindowDimensions().width < 800;
  const { data, busy } = useWater();
  const [date, setDate] = useState(indiaDate(1));
  const [answer, setAnswer] = useState<number>();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);

  function clear() {
    setAnswer(undefined);
    setError('');
  }

  async function lookup() {
    if (pending || !date) return;
    clear();
    if (date < indiaDate(1)) {
      setError('Choose a future date after today in India.');
      return;
    }
    setPending(true);
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 36000);
    try {
      const response = await fetch(API + '/api/reading', {
        method: 'POST', headers: {'Content-Type':'application/json'},
        signal: controller.signal,
        body: JSON.stringify({district:data.district, area:data.area, date}),
      });
      const result = await response.json();
      if (response.ok && typeof result === 'number') setAnswer(result);
      else setError(result.error || 'Could not verify the forecast.');
    } catch {
      setError('Unable to reach the reading service. Please retry.');
    } finally {
      clearTimeout(timer);
      setPending(false);
    }
  }

  function change(value:string) {
    clear();
    setDate(value);
  }

  return <SafeAreaView edges={[]} style={ui.page}>
    <ScrollView contentContainerStyle={[ui.wrap,narrow&&{paddingHorizontal:14,paddingVertical:14,gap:14}]} keyboardShouldPersistTaps="handled">
      <Banner caption="Seasonal outlook" title="Groundwater forecast" subtitle={data.label+', Maharashtra'}/>
      <View style={{flexDirection:narrow?'column':'row',gap:18}}>
      <View style={[ui.card,{flex:narrow?undefined:1.3,gap:20}]}>
        <View style={ui.row}><CalendarDays size={21} color={teal}/><Text style={ui.title}>Choose a future date</Text></View>
        {Platform.OS === 'web'
          ? <input type="date" aria-label="Forecast date" min={indiaDate(1)}
              value={date} disabled={pending} onChange={e => change(e.target.value)}
              style={{fontSize:16,color:ink,padding:15,border:'1px solid #ccdbdf',backgroundColor:'#f7fafa',borderRadius:12}} />
          : <TextInput accessibilityLabel="Forecast date" style={styles.input} editable={!pending}
              placeholder="YYYY-MM-DD" value={date} onChangeText={change}/>}
        <View style={styles.dates}>
          {[1,7,30,90].map(days => <Pressable key={days} disabled={pending}
            style={[styles.chip,date===indiaDate(days)&&{backgroundColor:'#d9f6ef',borderColor:'#4fb59d'}]} onPress={() => change(indiaDate(days))}>
            <Text style={ui.link}>{days === 1 ? 'Tomorrow' : 'In ' + days + ' days'}</Text>
          </Pressable>)}
        </View>
        <Text style={ui.text}>The estimate uses local readings from similar dates in past years. It excludes changes in rainfall and pumping.</Text>
        <Pressable disabled={pending || !date || busy} onPress={lookup}
          style={[ui.button,(pending || !date || busy) && {opacity:0.55}]}>
          <Text style={styles.buttonText}>{pending ? 'Estimating…' : 'Get forecast'}</Text>
        </Pressable>
        {!!error && <Text accessibilityRole="alert" style={{color:'#b91c1c'}}>{error}</Text>}
      </View>
      <View style={[ui.card,{flex:narrow?undefined:1,backgroundColor:'#e3f5f1',borderColor:'#cce7e2',alignItems:'center',justifyContent:'center',gap:15,minHeight:195}]}>
        <View style={{padding:14,backgroundColor:'white',borderRadius:20}}><Waves size={28} color={teal}/></View>
        <Text style={ui.label}>ESTIMATED DEPTH · METRES</Text>
        <Text accessibilityLiveRegion="polite" selectable style={{fontSize:52,color:ink,fontWeight:'700',letterSpacing:-2}}>{pending?'…':answer??'—'}</Text>
        <Text style={{color:muted}}>{date}</Text>
      </View>
      </View>
    </ScrollView>
  </SafeAreaView>;
}

const styles = StyleSheet.create({
  input:{padding:14,borderWidth:1,borderColor:line,borderRadius:12},
  dates:{flexDirection:'row',flexWrap:'wrap',gap:8},
  chip:{padding:10,borderRadius:10,borderWidth:1,borderColor:line},
  buttonText:{fontSize:16,textAlign:'center',color:'white',fontWeight:'700'},
});
