import { Droplet, LayoutDashboard, ChartSpline, Bell, Map, Sparkles } from 'lucide-react-native';
import { ui, ink, teal, muted, line, paper } from './Design';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePathname, useRouter } from 'expo-router';
import { AreaSearch, Area } from './AreaSearch';
import React, { createContext, useContext, useEffect, useState } from 'react';
import { View, Text, Pressable, useWindowDimensions, ActivityIndicator } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export const API = process.env.EXPO_PUBLIC_API_URL || 'http://127.0.0.1:5050';
type Observation = {day: string; value: number};
type Snapshot = {
  revision: number; district: string; area:string; label:string; source: string; latest: Observation;
  count: number; trend: Observation[];
  stations: (Observation & {time: string; name: string; lat: number; lon: number})[];
  weather: {rain: number[]; soil: number; days: string[]} | null;
};
const defaults = { warning: 10, critical: 15, read: [] as string[], notify: false };
type Preferences = typeof defaults;
type Water = {
  archived: boolean; setArchived: (v:boolean) => void; data: Snapshot; busy: boolean; refresh: () => void; select: (name: string) => void;
  prefs: Preferences; save: (changes: Partial<Preferences>) => void;
};
const Context = createContext<Water | null>(null);
export const useWater = () => useContext(Context)!;

// Keep navigation and area search available during API downtime.
export function withWater(Screen: React.ComponentType) {
  return function ConnectedScreen() {
    const value = useContext(Context);
    return value ? <Screen /> : <View style={{flex:1}} />;
  };
}

export function WaterProvider({children}: React.PropsWithChildren) {
  const path = usePathname();
  const router = useRouter();
  const {width} = useWindowDimensions();
  const desktop = width >= 1050;
  const routes = [
    ['/', 'Monitor', LayoutDashboard], ['/reading','Forecast',ChartSpline],
    ['/alerts','Alerts',Bell], ['/map','Map',Map], ['/chatbot','Assistant',Sparkles],
  ] as const;
  const [district, setDistrict] = useState('Pune');
  const [area, setArea] = useState('');
  function select(name:string, id='') {
    setDistrict(name);
    setArea(id);
    setArchived(!!id);
  }
  const [archived, setArchived] = useState(false);
  const [version, reload] = useState(0);
  const [data, setData] = useState<Snapshot>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(true);
  const [prefs, setPrefs] = useState(defaults);
  const refresh = () => reload(v => v + 1);
  useEffect(() => {
    AsyncStorage.getItem('water-prefs').then(raw => {
      if (raw) setPrefs({...defaults, ...JSON.parse(raw)});
    }).catch(() => setError('Could not load saved preferences.'));
    const timer = setInterval(refresh, 600000);
    return () => clearInterval(timer);
  }, []);
  function save(changes: Partial<Preferences>) {
    const next = {...prefs, ...changes};
    setPrefs(next);
    AsyncStorage.setItem('water-prefs', JSON.stringify(next)).catch(() => setError('Preferences could not be saved.'));
  }
  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setBusy(true);
    setError('');
    const timer = setTimeout(() => controller.abort(), 20000);
    fetch(API + '/api/data?district=' + encodeURIComponent(district) + '&area=' + encodeURIComponent(area) + '&archive=' + Number(archived) + '&refresh=' + Number(version > 0), {signal: controller.signal})
      .then(r => { if (!r.ok) throw Error(); return r.json(); })
      .then(result => { if (active) setData(result); })
      .catch(() => { if (active) setError('Cannot load ' + district + '. Check the Flask server and retry.'); })
      .finally(() => { clearTimeout(timer); if (active) setBusy(false); });
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [district, area, version, archived]);
  useEffect(() => {
    if (!data || !prefs.notify || data.source === 'Historical CSV' ||
        typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
    const flagged = data.stations.filter(s => s.day === data.latest.day && s.value >= prefs.warning);
    const id = [data.district, data.latest.day, flagged.length].join('/');
    if (flagged.length && Date.now() - Date.parse(data.latest.day) < 172800000 &&
        localStorage.getItem('water-notified') !== id) {
      try {
        new Notification(data.district, {body: flagged.length + ' sites at or above the warning limit'});
      } catch {
        setError('Desktop alerts are unavailable in this browser.');
        return;
      }
      localStorage.setItem('water-notified', id);
    }
  }, [data, prefs]);
  return <View style={{flex:1,backgroundColor:paper}}>
    <SafeAreaView edges={['top']} style={{backgroundColor:'white',zIndex:20,borderBottomWidth:1,borderColor:line}}>
      <View style={[ui.spread,{maxWidth:1240,width:'100%',alignSelf:'center',height:desktop?78:64,paddingHorizontal:desktop?24:14}]}>
        <Pressable onPress={() => router.navigate('/')} style={[ui.row,{gap:7}]}>
          <View style={{backgroundColor:teal,borderRadius:13,width:36,height:36,alignItems:'center',justifyContent:'center'}}>
            <Droplet size={24} color="white" fill="#52cabb"/>
          </View>
          <Text style={{fontSize:desktop?25:20,fontWeight:'800',color:ink,letterSpacing:-1}}>Jalvani</Text>
        </Pressable>
        {desktop && <View style={[ui.row,{gap:3}]}>
          {routes.map(([href,label,Icon]) => {
            const active = path === href;
            const color = active ? teal : muted;
            return <Pressable key={href} accessibilityRole="link" accessibilityState={{selected:active}}
              onPress={() => router.navigate(href)} style={({pressed})=>[ui.row,{paddingHorizontal:12,paddingVertical:12,
                borderRadius:12,gap:7,backgroundColor:active || pressed ? '#e0f5f0':'transparent'}]}>
              <Icon size={17} color={color}/><Text style={{color,fontSize:14,fontWeight:'600'}}>{label}</Text>
            </Pressable>;
          })}
        </View>}
        <AreaSearch api={API} select={(item:Area) => select(item.district, item.id)}/>
      </View>
    </SafeAreaView>
    {!!error && <Pressable onPress={refresh}><Text style={{padding:16,color:'#a13216'}}>{error} Tap to retry.</Text></Pressable>}
    {(!data || data.area !== area || data.district !== district) && busy && <View style={[ui.row,{position:'absolute',top:150,alignSelf:'center',zIndex:2}]}>
      <ActivityIndicator color={teal}/><Text style={ui.text}>Loading {district} readings…</Text>
    </View>}
    <Context.Provider value={data && data.area === area && data.district === district ? {archived, setArchived, data, busy, refresh, select, prefs, save} : null}>
      {children}
    </Context.Provider>
  </View>;
}
