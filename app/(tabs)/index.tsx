import React, {useState} from 'react';
import {View,Text,Pressable,ScrollView,RefreshControl,useWindowDimensions} from 'react-native';
import {useRouter} from 'expo-router';
import {CloudRain, Sprout, Waves, RefreshCw, Archive, MapPin, ArrowUpRight, RadioTower, ChevronDown, ChartSpline} from 'lucide-react-native';
import Svg,{Path,Defs,LinearGradient,Stop,Circle,Line} from 'react-native-svg';
import {withWater,useWater} from '@/hooks/Water';
import {Banner,ui,ink,teal,line,muted} from '@/hooks/Design';

export default withWater(Monitor);
const format=(day:string,year=true)=>new Date(day+'T12:00:00').toLocaleDateString('en-GB',
  {day:'numeric',month:'short',year:year?'numeric':undefined});

function Trend() {
  const {data}=useWater();
  const [width,resize]=useState(0);
  const [chosen,choose]=useState<number>();
  const expandedFlex = useWindowDimensions().width < 920 ? undefined : 1.8;
  const points=data.trend;
  const values=points.map(p=>p.value);
  const min=Math.min(...values), span=Math.max(Math.max(...values)-min,0.1);
  const lower=min-0.15*span, range=span*1.3;
  const selected=chosen ?? points.length-1;
  const w=Math.max(0,width-88);
  const x=(i:number)=>22+(points.length===1?w/2:i*w/(points.length-1));
  const y=(value:number)=>165-(value-lower)/range*154;
  const path=points.map((p,i)=>(i?'L':'M')+x(i)+' '+y(p.value)).join(' ');
  const long=points[0].day.slice(0,4)!==data.latest.day.slice(0,4);
  return <View style={[ui.card,{flex:expandedFlex,minWidth:0,gap:14}]}>
    <View style={ui.row}><ChartSpline color={teal} size={20}/><Text style={ui.title}>Groundwater trend</Text></View>
    <View style={ui.spread}>
      <Text style={ui.text}>Daily mean · m</Text>
      <Text style={[ui.link,{fontSize:13}]}>{format(points[selected].day)}  ·  {points[selected].value} m</Text>
    </View>
    <View onLayout={e=>resize(e.nativeEvent.layout.width)} style={{height:202}}>
      {!!width && <>
        <View style={{position:'absolute',left:0,top:0,right:0,height:180}}>
          {[0,1,2,3,4].map(i=><Text key={i} style={{position:'absolute',top:3+38.5*i,color:muted,fontSize:11}}>
            {(lower+range*(1-i/4)).toFixed(span<1?2:1)}
          </Text>)}
        </View>
        <View style={{marginLeft:44}}>
          <Svg height={180} width={Math.max(1,width-44)}>
            <Defs><LinearGradient id="trendFill" x2="0%" y2="100%">
              <Stop stopColor="#1eb7a5" stopOpacity=".28"/><Stop offset="1" stopColor="#1eb7a5" stopOpacity=".02"/>
            </LinearGradient></Defs>
            {[0,1,2,3,4].map(i=><Line key={i} x1={0} x2={w+21} y1={11+i*38.5} y2={11+i*38.5} stroke={line} strokeDasharray="4 4"/>)}
            <Path d={path+' L'+x(points.length-1)+' 165 L'+x(0)+' 165 Z'} fill="url(#trendFill)"/>
            <Path d={path} stroke={teal} fill="none" strokeWidth={3} strokeLinejoin="round"/>
            <Circle cx={x(selected)} cy={y(values[selected])} r={10} fill="#17af9b" opacity=".22"/>
            {points.map((p,i)=><Circle key={p.day} cx={x(i)} cy={y(p.value)} r={4.5} stroke={teal} strokeWidth={2.5} fill={selected===i?teal:'white'}/>)}
          </Svg>
          {points.map((p,i)=><Pressable key={p.day} accessibilityLabel={format(p.day)+' '+p.value+' m'}
            onPress={()=>choose(i)} onHoverIn={()=>choose(i)}
            style={{position:'absolute',left:x(i)-18,width:36,height:202,alignItems:'center',justifyContent:'flex-end'}}>
            {(width>490 || i%2===0 || points.length<4) && <Text numberOfLines={1} style={{width:62,textAlign:'center',fontSize:11,color:muted}}>
              {long ? p.day.slice(5,7)+'/'+p.day.slice(2,4) : format(p.day,false)}
            </Text>}
          </Pressable>)}
        </View>
      </>}
    </View>
    <Text style={{color:muted,fontSize:12}}>Each point represents a sampling date. Sites and intervals can vary.</Text>
  </View>;
}

function Monitor() {
  const {data,archived,setArchived,select,refresh,busy}=useWater();
  const [expanded,expand]=useState(false);
  const {width}=useWindowDimensions();
  const mobile=width<760;
  const router=useRouter();
  const weatherDay=data.weather?format(data.weather.days[0]):'Unavailable';
  const metrics=[
    {icon:Waves,label:'Mean groundwater level',value:data.latest.value,unit:'m',note:data.count+(data.count===1?' observation · ':' observations · ')+format(data.latest.day),color:teal,tint:'#def7f1'},
    {icon:CloudRain,label:'Rainfall forecast',value:data.weather?.rain[0],unit:'mm',note:'Open-Meteo · '+weatherDay,color:'#3275c6',tint:'#e6f0ff'},
    {icon:Sprout,label:'Surface soil moisture',value:data.weather?.soil,unit:'%',note:'Open-Meteo · '+weatherDay,color:'#518231',tint:'#ecf5db'},
  ];
  return <ScrollView style={ui.page} contentContainerStyle={[ui.wrap,mobile&&{padding:14,paddingHorizontal:14,paddingVertical:14,gap:14}]}
    refreshControl={<RefreshControl refreshing={busy} onRefresh={refresh}/>}>
    <Banner caption="Groundwater monitor" title={data.label+', Maharashtra'}
      subtitle={data.source+'   ·   Latest reading '+format(data.latest.day)}>
      <View style={[ui.row,{marginTop:9,flexWrap:'wrap'}]}>
        <Pressable disabled={busy} onPress={refresh} style={[ui.row,{backgroundColor:'white',borderRadius:11,paddingVertical:11,paddingHorizontal:15,gap:7}]}>
          <RefreshCw size={15} color={ink}/><Text style={{fontSize:13,fontWeight:'700',color:ink}}>{busy?'Loading…':'Refresh'}</Text>
        </Pressable>
        <Pressable disabled={busy} onPress={()=>data.area?select(data.district):setArchived(!archived)}
          style={[ui.row,{paddingHorizontal:13,paddingVertical:10,borderWidth:1,borderColor:'#ffffff77',backgroundColor:'#0b4356a6',borderRadius:11,gap:7}]}>
          <Archive size={15} color="white"/><Text style={{fontSize:13,fontWeight:'600',color:'white'}}>{data.area?'Full district':archived?'Recent readings':'View archive'}</Text>
        </Pressable>
      </View>
    </Banner>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:mobile?10:18}}>
      {metrics.map(({icon:Icon,label,value,unit,note,color,tint},i)=>
        <View key={label} style={[ui.card,{flexGrow:1,flexBasis:mobile&&i===0?'100%':0,padding:mobile?14:21,gap:8}]}>
          <View style={[ui.spread,mobile&&i>0&&{flexDirection:'column-reverse',alignItems:'flex-start'}]}>
            <Text style={{color:'#425f71',fontWeight:'600',fontSize:mobile?13:15,flexShrink:1}}>{label}</Text>
            <View style={{backgroundColor:tint,borderRadius:13,padding:10}}><Icon color={color} size={21}/></View>
          </View>
          <Text style={{fontSize:mobile?30:37,letterSpacing:-1,fontWeight:'700',color:ink}}>{value??'—'} <Text style={{color:muted,fontSize:17,fontWeight:'500'}}>{unit}</Text></Text>
          <Text style={{fontSize:12,color:muted,lineHeight:18}}>{note}</Text>
        </View>)}
    </View>
    <View style={{flexDirection:width<920?'column':'row',gap:18,alignItems:expanded&&width>=920?'flex-start':'stretch'}}>
      <Trend key={data.revision}/>
      <View style={[ui.card,{flex:width<920?undefined:1,gap:12}]}>
        <View style={ui.spread}>
          <View style={ui.row}><RadioTower size={19} color={teal}/><Text style={ui.title}>Station readings</Text></View>
          <Text style={[ui.link,{backgroundColor:'#def7f1',paddingHorizontal:9,paddingVertical:4,borderRadius:10}]}>{data.stations.length}</Text>
        </View>
        {data.stations.slice(0,expanded?undefined:3).map(s=><View key={s.lat+'/'+s.lon} style={[ui.row,{borderBottomWidth:1,borderColor:line,paddingVertical:10}]}>
          <MapPin color={teal} size={17}/>
          <View style={{flex:1,gap:4}}>
            <Text style={{color:ink,fontWeight:'600',fontSize:15}}>{s.name}</Text>
            <Text style={{color:muted,fontSize:12}}>{format(s.day)} {s.time.slice(11,16)}</Text>
          </View>
          <Text style={{fontWeight:'700',color:ink,fontSize:16}}>{s.value} m</Text>
        </View>)}
        <View style={[ui.spread,{flexWrap:'wrap',marginTop:'auto',paddingTop:8}]}>
          <Pressable onPress={()=>router.navigate('/map')} style={ui.row}><Text style={ui.link}>Open map</Text><ArrowUpRight size={16} color={teal}/></Pressable>
          {data.stations.length>3 && <Pressable onPress={()=>expand(!expanded)} style={ui.row}><Text style={ui.link}>{expanded?'Show less':'View all'}</Text><ChevronDown size={16} color={teal}/></Pressable>}
        </View>
      </View>
    </View>
  </ScrollView>;
}
