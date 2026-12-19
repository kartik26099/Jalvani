import {Banner,ui,ink,muted,teal,line} from '@/hooks/Design';
import {withWater, useWater} from '@/hooks/Water';
import React, { useState } from 'react';
import { View, Text, useWindowDimensions, ScrollView, TouchableOpacity, TextInput, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { TriangleAlert as AlertTriangle, CircleCheck as CheckCircle, Clock, Settings, Bell } from 'lucide-react-native';

export default withWater(AlertsScreen);

function AlertsScreen() {
  const narrow=useWindowDimensions().width<820;
  const {data, prefs, save} = useWater();
  const [settings, show] = useState(false);
  const [warning, setWarning] = useState(String(prefs.warning));
  const [critical, setCritical] = useState(String(prefs.critical));
  const [error, setError] = useState('');
  function apply() {
    if (!warning.trim() || !critical.trim() || !Number.isFinite(+warning) ||
        !Number.isFinite(+critical) || +warning < 0 || +critical <= +warning) {
      setError('Use a non-negative warning limit and a higher critical limit.');
      return;
    }
    save({warning:+warning, critical:+critical});
    show(false);
    setError('');
  }
  async function notify(enabled:boolean) {
    setError('');
    if (!enabled) return save({notify:false});
    if (typeof Notification === 'undefined' || await Notification.requestPermission() !== 'granted') {
      setError('Desktop notifications unavailable or blocked. In-app alerts remain enabled.');
      return;
    }
    save({notify:true});
  }
  const alerts = data.stations.filter(s => s.value >= prefs.warning).map(s => {
    const type = s.value >= prefs.critical ? 'critical' : 'warning';
    const id = [data.district,s.lat,s.lon,s.time,s.value,type].join('/');
    return {id, type, title: type === 'critical' ? 'Critical limit reached' : 'Warning limit reached',
      message:s.name + ' · ' + s.value + ' m', timestamp:s.time.replace('T',' '), location:data.district,
      acknowledged:prefs.read.includes(id)};
  });
  const acknowledgeAlert = (id:string) => save({read:[...prefs.read,id]});

  const active = alerts.filter(a => !a.acknowledged);
  const history = alerts.filter(a => a.acknowledged);
  return <SafeAreaView edges={[]} style={ui.page}>
    <ScrollView contentContainerStyle={[ui.wrap,narrow&&{paddingHorizontal:14,paddingVertical:14,gap:14}]} keyboardShouldPersistTaps="handled">
      <Banner caption="Station monitoring" title="Alert center" subtitle={data.label+'  ·  '+data.source}/>
      <View style={{flexDirection:narrow?'column':'row',gap:18,alignItems:narrow?'stretch':'flex-start'}}>
        <View style={[ui.card,{flex:narrow?undefined:1,gap:18}]}>
          <View style={ui.spread}>
            <Text style={ui.title}>Alert settings</Text>
            <TouchableOpacity accessibilityLabel="Settings" onPress={()=>show(!settings)} style={ui.row}>
              <Settings size={16} color={teal}/><Text style={ui.link}>{settings?'Close':'Edit'}</Text>
            </TouchableOpacity>
          </View>
          {[{label:'Warning',value:warning,limit:prefs.warning,set:setWarning,color:'#ab610b'},
            {label:'Critical',value:critical,limit:prefs.critical,set:setCritical,color:'#ba4148'}].map(item=>
            <View key={item.label} style={ui.spread}>
              <View style={ui.row}><AlertTriangle color={item.color} size={17}/><Text style={ui.text}>{item.label}</Text></View>
              {settings?<TextInput accessibilityLabel={item.label+' limit in metres'} style={{borderWidth:1,borderColor:line,padding:10,borderRadius:10,width:90}} value={item.value} onChangeText={item.set} keyboardType="decimal-pad"/>
                :<Text style={{color:ink,fontWeight:'700'}}>≥ {item.limit} m</Text>}
            </View>)}
          {settings&&<TouchableOpacity onPress={apply} style={ui.button}><Text style={{color:'white',fontWeight:'700'}}>Save limits</Text></TouchableOpacity>}
          <View style={[ui.spread,{borderTopWidth:1,borderColor:line,paddingTop:16}]}>
            <Bell size={18} color={teal}/><Text style={[ui.text,{flex:1}]}>Desktop alerts while open</Text>
            <Switch value={prefs.notify} onValueChange={notify} trackColor={{false:line,true:teal}}/>
          </View>
          {!!error&&<Text style={{color:'#b91c1c'}}>{error}</Text>}
          <Text style={ui.text}>Limits apply to the latest observation at each site. Archived readings do not indicate current conditions.</Text>
        </View>
        <View style={[ui.card,{flex:narrow?undefined:1.7,gap:16}]}>
          <Text style={ui.title}>Active alerts · {active.length}</Text>
          {!active.length&&<View style={{alignItems:'center',paddingVertical:34,gap:14}}>
            <View style={{borderRadius:32,backgroundColor:'#def7f1',padding:15}}><CheckCircle size={31} color={teal}/></View>
            <Text style={{fontWeight:'700',fontSize:18,color:ink}}>No pending alerts</Text>
            <Text style={ui.text}>{data.stations.length} sites checked against your limits</Text>
          </View>}
          {[...active,...history].map((item,i)=><View key={item.id} style={{gap:10,borderTopWidth:1,borderColor:line,paddingTop:16}}>
            {history.length>0&&i===active.length&&<Text style={ui.title}>Acknowledged</Text>}
            <Text style={{color:item.acknowledged?muted:item.type==='critical'?'#ba4148':'#ab610b',fontWeight:'600'}}>{item.title}</Text>
            <Text style={{fontWeight:'600',fontSize:17,color:ink}}>{item.message}</Text>
            <View style={[ui.spread,{flexWrap:'wrap'}]}>
              <View style={ui.row}><Clock color={muted} size={14}/><Text style={ui.text}>{item.timestamp}</Text></View>
              {!item.acknowledged&&<TouchableOpacity onPress={()=>acknowledgeAlert(item.id)}><Text style={ui.link}>Acknowledge</Text></TouchableOpacity>}
            </View>
          </View>)}
        </View>
      </View>
    </ScrollView>
  </SafeAreaView>;
}
