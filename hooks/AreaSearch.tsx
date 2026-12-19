import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, Pressable, StyleSheet, Platform, Keyboard, useWindowDimensions } from 'react-native';
import { Search, X } from 'lucide-react-native';

export type Area = {id:string; district:string; label:string; name:string; kind:string};
const normalize = (s:string) => s.toLowerCase().replace(/[,.-]/g, ' ').trim();

export function AreaSearch({api, select}: {api:string; select:(item:Area)=>void}) {
  const width = useWindowDimensions().width;
  const [items, setItems] = useState<Area[]>([]);
  const [open, show] = useState(false);
  const panel = useRef<View>(null);
  useEffect(() => {
    if (!open || Platform.OS !== 'web') return;
    const outside = (event: Event) => {
      const element = panel.current as unknown as HTMLElement | null;
      if (event.target instanceof Node && !element?.contains(event.target)) show(false);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [open]);
  const [text, change] = useState('');
  const [failed, fail] = useState(false);
  const [attempt, retry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fail(false);
    fetch(api + '/api/areas', {signal:controller.signal}).then(r => {
      if (!r.ok) throw Error();
      return r.json();
    }).then(setItems).catch(() => {if (!controller.signal.aborted) fail(true);});
    return () => controller.abort();
  }, [attempt, api]);
  const q = normalize(text);
  const words = q.split(/\s+/);
  const rank = (a:Area) => normalize(a.name) === q ? 0 : normalize(a.name).startsWith(q) ? 1 : 2;
  const matches = (q ? items.filter(a => words.every(w => normalize(a.label).includes(w)))
    .sort((a,b) => rank(a) - rank(b)) : items).slice(0,6);
  function close() { show(false); change(''); Keyboard.dismiss(); }
  function choose(item:Area) { select(item); close(); }
  return <View ref={panel} style={[styles.panel,{maxWidth:width>=1050?310:430}]}>
    <View style={styles.field}>
      <Search size={19} color="#007e78"/>
      <TextInput style={styles.input} placeholder={width < 500 ? 'Search area' : 'Search district, block or village'}
        accessibilityLabel="Search Maharashtra areas" placeholderTextColor="#64748b"
        value={text} onPressIn={() => show(true)} onFocus={() => show(true)} onChangeText={v => {change(v);show(true);}}
        onKeyPress={e => {if(e.nativeEvent.key === 'Escape') close();}} autoCorrect={false} returnKeyType="search"
        onSubmitEditing={() => {if (q && matches.length) choose(matches[0]);}} />
      {open && <Pressable onPress={close} accessibilityLabel="Close search" hitSlop={8}>
        <X size={19} color="#475569"/>
      </Pressable>}
    </View>
    {open && <View style={[styles.results,{width:Math.min(360,width-28)}]}>
      {failed ? <Pressable onPress={() => retry(v => v+1)}><Text style={styles.hint}>Search unavailable. Tap to retry.</Text></Pressable>
        : !items.length ? <Text style={styles.hint}>Loading areas…</Text>
        : !matches.length ? <Text style={styles.hint}>No match in Maharashtra. Try a district or another spelling.</Text>
        : matches.map(item => <Pressable key={item.id || item.district} onPress={() => choose(item)}
            style={({pressed}) => [styles.row, pressed && {backgroundColor:'#e0f2fe'}]}>
            <Text style={styles.label} numberOfLines={1}>{item.label}</Text>
            <Text style={styles.hint}>{item.kind}{item.id ? ' · Archive' : ''}</Text>
          </Pressable>)}
    </View>}
  </View>;
}
const styles = StyleSheet.create({
  panel:{flex:1,zIndex:20},
  field:{borderWidth:1,borderColor:'#dfe8eb',backgroundColor:'#f5f8f9',borderRadius:12,paddingHorizontal:14,flexDirection:'row',alignItems:'center',gap:10},
  input:{flex:1,minWidth:0,height:42,fontSize:14,color:'#0f172a'},
  results:{position:'absolute',top:51,right:0,borderWidth:1,borderColor:'#dfe8eb',shadowColor:'#102f41',shadowOpacity:0.13,shadowRadius:18,shadowOffset:{width:0,height:8},elevation:6,borderRadius:12,backgroundColor:'white',padding:8},
  row:{flexDirection:'row',alignItems:'center',padding:10,gap:8},
  label:{flex:1,color:'#0c4a6e',fontSize:15,fontWeight:'600'},
  hint:{color:'#475569',fontSize:13},
});
