import {ui,teal} from '@/hooks/Design';
import { MapPin } from 'lucide-react-native';
import React from 'react';
import { Platform, Text, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import { API, withWater, useWater } from '@/hooks/Water';

export default withWater(MapScreen);

function MapScreen() {
  const narrow=useWindowDimensions().width<740;
  const {data, prefs} = useWater();
  const uri = API + '/map?district=' + encodeURIComponent(data.district)
    + '&area=' + encodeURIComponent(data.area)
    + '&revision=' + data.revision + '&archive=' + Number(data.source === 'Historical CSV')
    + '&warning=' + prefs.warning + '&critical=' + prefs.critical;
  return <SafeAreaView edges={[]} style={ui.page}>
    <View style={[ui.wrap,{flex:1},narrow&&{paddingHorizontal:14,paddingVertical:14,gap:12}]}>
      <View style={ui.row}>
        <View style={{padding:13,borderRadius:16,backgroundColor:'#dbf4ee'}}><MapPin size={23} color={teal}/></View>
        <View style={{flex:1,gap:4}}>
          <Text style={ui.title}>{data.label} stations</Text>
          <Text style={ui.text}>{data.source} · {data.stations.length} sites · Select a marker for readings</Text>
        </View>
      </View>
      <View style={[ui.card,{padding:0,flex:1,overflow:'hidden'}]}>
    {Platform.OS === 'web'
      ? <iframe key={uri} title="Station map" src={uri} allow="geolocation" style={{border:0, flex:1, width:'100%'}} />
      : <WebView source={{uri}} geolocationEnabled style={{flex:1}} />}
      </View>
    </View>
  </SafeAreaView>;
}
