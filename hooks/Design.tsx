import React from 'react';
import { View, Text, StyleSheet, useWindowDimensions } from 'react-native';
import Svg, { Path, G, Rect, Circle, Defs, LinearGradient, Stop } from 'react-native-svg';

export const ink='#103347', teal='#007e78', muted='#577083', paper='#f3f7f8', line='#dfe8eb';
export const ui=StyleSheet.create({
  page:{flex:1,backgroundColor:paper},
  wrap:{width:'100%',alignSelf:'center',maxWidth:1240,paddingHorizontal:24,paddingVertical:26,gap:20},
  card:{backgroundColor:'white',borderRadius:20,borderWidth:1,borderColor:line,padding:22},
  row:{flexDirection:'row',alignItems:'center',gap:10},
  spread:{flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:10},
  title:{color:ink,fontSize:20,fontWeight:'700',letterSpacing:-0.5},
  text:{color:muted,fontSize:14,lineHeight:21},
  label:{fontSize:11,fontWeight:'700',letterSpacing:1.6,color:teal},
  link:{fontSize:14,fontWeight:'700',color:teal},
  button:{paddingVertical:13,paddingHorizontal:18,backgroundColor:teal,borderRadius:12,alignItems:'center'},
});

// Layered reservoir landscape drawn in the header coordinate system.
function Reservoir({compact}:{compact:boolean}) {
  const trees = (x:number,y:number,n:number,color:string) => Array.from({length:n},(_,i)=>{
    const scale=0.28 + ((i*7)%11)/14;
    return <Path key={i} transform={'translate('+(x+i*12)+' '+(y-i*0.9)+') scale('+scale+')'}
      d="M0 0L-10 0 -4 -12 -8 -12 -3 -22 -6 -22 0 -37 6 -22 3 -22 8 -12 4 -12 10 0Z" fill={color}/>;
  });
  return <View pointerEvents="none" style={StyleSheet.absoluteFill}>
    <Svg width="100%" height="100%" viewBox={compact?'555 0 435 220':'0 0 1200 220'} preserveAspectRatio="none">
      <Defs>
        <LinearGradient id="sky" x2="0%" y2="100%">
          <Stop stopColor="#69d3d3"/><Stop offset="0.69" stopColor="#f4f0bb"/>
        </LinearGradient>
        <LinearGradient id="lake" x2="0%" y2="100%">
          <Stop stopColor="#99e9cf"/><Stop offset="1" stopColor="#078c9e"/>
        </LinearGradient>
        <LinearGradient id="shade" x1={compact?"46%":"0%"} x2={compact?"82%":"100%"} y2="0%">
          <Stop stopColor="#07394a"/><Stop offset={compact?0.36:0.33} stopColor="#083f50" stopOpacity={0.98}/>
          <Stop offset={compact?1:0.69} stopColor="#064e5b" stopOpacity={compact?0.22:0}/>
        </LinearGradient>
      </Defs>
      <Rect width="1200" height="220" fill="url(#sky)"/>
      <Circle cx="889" cy="80" r="50" fill="#fff8cd" opacity=".3"/>
      <Circle cx="889" cy="80" r="37" fill="#fff6c5"/>
      <Path fill="#ffffff" opacity=".52" d="M642 63q9-9 29-6q20-20 42-4q20-5 37 10zM986 43q14-10 24-6q13-9 29 1l35 5z"/>
      <Path fill="#7ac7b8" d="M290 150L619 48 692 81 747 65 795 97 826 88 903 118 1023 47 1087 72 1150 31 1200 10V170H290Z"/>
      <Path fill="#48aeaa" d="M340 143L579 92 683 68 779 118 806 110 865 133 984 88 1042 106 1143 57 1200 65V160H340Z"/>
      <Path fill="#268c90" d="M550 125L634 89 710 111 742 110 823 136H955L1084 91 1200 112V166H550Z"/>
      <Rect y="139" width="1200" height="82" fill="url(#lake)"/>
      <Path fill="#fdf4bd" opacity=".85" d="M845 140h86l-63 3h38l-11 2h-29l48 2h-53l31 4h-48l50-5-58-1zM854 155h39l-21 2zM834 161h53l-42 2zM821 170h36l-21 2z"/>
      <Path fill="#126673" d="M300 89Q549 63 678 115L798 144 618 157H300Z"/>
      <Path fill="#187978" d="M940 142L1030 122 1071 113 1106 116 1200 73V147Z"/>
      {trees(1024,128,18,'#187978')}
      <Path fill="#0b5965" d="M954 166Q1025 150 1080 147L1200 114V193Z"/>
      {trees(1060,151,15,'#0b5965')}
      <Path fill="#063e50" d="M881 220Q986 184 1076 179T1200 149V220ZM342 214L412 119Q552 128 655 169L775 190 606 220Z"/>
      <G transform="translate(1100 182) scale(1.8)">{trees(0,0,7,'#063e50')}</G>
      {trees(527,157,10,'#08485a')}
      <Path stroke="#c6f6df" opacity=".7" strokeWidth="1.5" d="M716 160h79m-20 19h76m-50 21h93m-8-31h56m-19-18h42m-101 31h94"/>
      <Path stroke="#175466" strokeWidth="2" fill="none" strokeLinecap="round" d="M772 42q8 0 11 6q3-6 11-6M809 31q5 0 8 5q3-5 9-5M813 58q5 0 7 4q2-4 8-4"/>
      <Rect width="1200" height="220" fill="url(#shade)"/>
    </Svg>
  </View>;
}

export function Banner({caption,title,subtitle,children}:{caption:string;title:string;subtitle:string;children?:React.ReactNode}) {
  const compact=useWindowDimensions().width<740;
  return <View style={{borderRadius:22,overflow:'hidden',backgroundColor:'#063e50',padding:compact?20:30,gap:9,justifyContent:'center',minHeight:compact?162:178}}>
    <Reservoir compact={compact}/>
    <Text style={[ui.label,{color:'#8ce8d4'}]}>{caption.toUpperCase()}</Text>
    <Text style={{fontSize:compact?27:36,color:'white',fontWeight:'700',letterSpacing:-1,maxWidth:compact?'95%':'63%'}}>{title}</Text>
    <Text style={{color:'#e2f4f5',fontSize:compact?13:15,lineHeight:21,maxWidth:compact?'90%':'58%'}}>{subtitle}</Text>
    {children}
  </View>;
}
