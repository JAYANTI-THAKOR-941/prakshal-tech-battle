const repeat = (n, draw) => Array.from({length:n}, (_, i) => <g key={i}>{draw(i)}</g>)
function Fan({x,y,r,spin}) {
  return <g transform={`translate(${x} ${y}) scale(${r/50})`}>
    <circle r="49" fill="#070d18" stroke="#536781" strokeWidth="2"/>
    <circle r="44" stroke="url(#rigGlow)" strokeWidth="5"/>
    <g className={spin ? 'rig-spin' : ''}>
      {repeat(9,i=><path transform={`rotate(${40*i})`} d="M-5 -8 Q-26 -27 -12 -38 Q-4 -42 8 -38 Q-3 -28 7 -8Z" fill="url(#rigSteel)"/>)}
    </g>
    <circle r="13" fill="#162238" stroke="#8ea5bf"/><circle r="7" fill="#344969"/>
  </g>
}
function Board(){
  return <g>
    <rect width="212" height="212" rx="4" fill="#172a39" stroke="#71929c" strokeWidth="2"/>
    {repeat(16,i=><path d={`M${50+i*4} 9v84l-26 26v75`} stroke="#39606b" strokeWidth="1" fill="none"/>)}
    {repeat(4,i=><rect x="3" y={10+i*22} width="26" height="19" rx="2" fill="url(#rigSteel)"/>)}
    <path d="M33 17H61V90L48 104H33Z M64 8H140V30H83Z" fill="url(#rigSteel)"/>
    {repeat(7,i=><path d={`M${34+i*3} 19v68`} stroke="#142232" strokeWidth="1.6"/>)}
    <rect x="74" y="39" width="59" height="66" rx="3" fill="#090f1b" stroke="#b4c4cc" strokeWidth="3"/>
    <rect x="83" y="48" width="41" height="48" fill="url(#rigPins)"/>
    <path d="M138 36V105H129" stroke="#d8e6f3" strokeWidth="2" fill="none"/>
    {repeat(4,i=><rect x={151+i*10} y="12" width="6" height="111" fill="#060d19" stroke="#a0b3be"/>)}
    {repeat(2,i=><rect x="30" y={144+i*38} width="105" height="8" fill="#080d18" stroke="#b5bdcb"/>)}
    <rect x="193" y="49" width="15" height="53" fill="url(#rigPins)"/>
    <rect x="139" y="114" width="7" height="21" fill="#9aafba"/>
    <circle cx="61" cy="124" r="3" fill="#dae7ed"/>
    <circle cx="43" cy="167" r="10" fill="url(#rigSteel)"/>
    <path d="M148 154H193V190H160L148 178Z" fill="url(#rigSteel)"/>
    {repeat(8,i=><rect x={14+i*22} y="201" width="17" height="6" fill="#060c17"/>)}
    {repeat(8,i=><circle cx="68" cy={35+i*9} r="3" fill="#c4dbe1"/>)}
  </g>
}
const zones = [[20,33,212,212],[95,73,57,64],[179,44,10,113],[76,148,89,18],[77,57,94,94],[17,270,151,63]]
function Part({i,name,boot}){
  if(i===0) return <Board/>
  if(i===1) return <><rect width="57" height="64" rx="4" fill="#146878"/><rect x="4" y="4" width="49" height="56" rx="5" fill="url(#rigSilver)"/><text x="28" y="39" textAnchor="middle" fill="#192d45" fontSize="21" fontWeight="800">{name.includes('i3')?'i3':'i5'}</text></>
  if(i===2) return <g transform="translate(10 0) rotate(90)"><rect width="113" height="10" fill="#22deb9"/>{repeat(8,n=><rect x={n*14+2} y="2" width="11" height="7" fill="#0b4a53"/>)}</g>
  if(i===3) return <><rect width="89" height="18" rx="2" fill="#0d1623" stroke="#f1c26e"/><text x="44" y="13" fontSize="11" textAnchor="middle" fill="white">{name.split(' ')[0]} GB</text></>
  if(i===4) return <Fan x={47} y={47} r={47} spin={boot}/>
  return <><rect width="151" height="63" rx="4" fill="url(#rigSteel)" stroke="#7486a1"/><rect x="5" y="5" width="141" height="53" rx="4" fill="#101a29"/><path d="M12 12H54L33 51H12Z" fill="url(#rigGlow)"/><text x="96" y="39" textAnchor="middle" fill="white" fontSize="21" fontWeight="800">{name.split(' ')[0]}W</text></>
}
export function Thumbnail({i,name}){
  const [, ,w,h]=zones[i]
  if (i===2) {
    const chips=name.includes('SO-DIMM')?4:8
    const width=chips*13+6
    const notch=name.includes('DDR4')?58:50
    return <svg aria-hidden="true" width="60" height="46" viewBox="0 0 116 48">
      <g transform={`translate(${(116-width)/2} 9)`}>
        <rect width={width} height="30" rx="2" fill={name.includes('DDR4')?'#184072':'#06776a'}/>
        {repeat(chips,n=><rect x={5+n*13} y="4" width="10" height="17" fill="#111e30"/>)}
        {repeat(chips*4,n=><rect x={4+n*3.25} y="25" width="2.5" height="5" fill="#f9cb6b"/>)}
        <rect x={chips===4?25:notch} y="24" width="4" height="7" fill="#eff3f8"/>
      </g>
    </svg>
  }
  if (i===3 && name.includes('SATA')) return <svg aria-hidden="true" width="60" height="46" viewBox="0 0 60 46">
    <rect x="4" y="5" width="52" height="36" rx="4" fill="#28394c"/>
    <rect x="10" y="10" width="40" height="25" rx="2" fill="#52697c"/>
    <text x="30" y="26" fontSize="10" textAnchor="middle" fill="white">SATA</text>
  </svg>
  return <svg aria-hidden="true" width="60" height="46" viewBox={`0 0 ${w} ${h}`}>
    {i===4 && name.includes('case') && <rect width={w} height={h} rx="6" fill="#14283c"/>}
    <g transform={name.includes('SFX')?'translate(21 9) scale(.72)':undefined}><Part i={i} name={name}/></g>
    {i===0 && <text x="114" y="178" fill="white" fontWeight="800" fontSize="38" textAnchor="middle">{name.slice(-5)}</text>}
  </svg>
}
export function IntelTower({s,index}){
  return <svg className="rig-tower" viewBox="0 0 440 425" role="img" aria-label={'Open PC case. '+(s.boot?'Powered on':index<6?'Highlighted location for step '+(index+1):'All components fitted')}>
    <Materials/>
    <ellipse cx="212" cy="387" rx="186" ry="20" fill="#030912" opacity=".6"/>
    <g transform="translate(36 36) skewY(5)">
      <path d="M0 0L74 -30H364L290 0Z" fill="url(#rigSteel)" stroke="#768fa9"/>
      <path d="M41 -5L87 -24H264L218 -5Z" fill="#132337"/>
      <path d="M41 -5L87 -24H264L218 -5Z" fill="url(#rigGrid)"/>
      <g transform="translate(290 0) skewY(-22)">
        <rect width="74" height="347" fill="#111e31" stroke="#5b7290" rx="5"/>
        <g transform="scale(.62 1)">{repeat(3,n=><Fan x={60} y={63+n*110} r={53} spin={s.boot}/>)}</g>
        <rect width="74" height="347" fill="url(#rigGrid)"/>
        <rect x="68" width="3" height="346" fill="url(#rigGlow)"/>
      </g>
      <rect width="290" height="347" rx="4" fill="url(#rigFrame)" stroke="#647896" strokeWidth="2"/>
      <rect x="9" y="9" width="271" height="250" rx="4" fill="#0b1424"/>
      <rect x="11" y="10" width="267" height="248" fill="url(#rigGrid)"/>
      <path d="M24 21H251V222M248 241V300H126" stroke="#455871" strokeWidth="11" fill="none"/>
      {repeat(3,i=><rect x="240" y={38+i*77} width="27" height="53" rx="12" fill="#050c18" stroke="#253855" strokeWidth="4"/>)}
      {repeat(2,i=><rect x={27+i*208} y="347" width="32" height="10" fill="#101a2b"/>)}
      {s[5] && repeat(4,i=><path d={`M220 ${95+i*5} Q${260+i*4} ${93+i*5} ${236+i*6} 180 T${160+i*2} 302`} fill="none" stroke={i%2?'#5c7496':'#121e30'} strokeWidth="5"/>)}
      <rect x="177" y="275" width="88" height="47" fill="url(#rigGrid)"/>
      {zones.map(([x,y],i)=>s[i] && <g key={i} transform={`translate(${x} ${y})`}><Part i={i} name={s[i]} boot={s.boot}/></g>)}
      {index<6 && zones.slice(index,index+1).map(([x,y,w,h])=><g key={index}>
        <rect x={x-3} y={y-3} width={w+6} height={h+6} rx="5" fill="#42efcf" fillOpacity=".17" stroke="#62ffdf" strokeWidth="3" strokeDasharray="7 4"/>
        <circle cx={x+w/2} cy={y+h/2} r="16" fill="#61fadd" stroke="#152e42" strokeWidth="3"/>
        <path d={`M${x+w/2-7} ${y+h/2}h14m-7 -7v14`} stroke="#102941" strokeWidth="3"/>
      </g>)}
      <circle cx="273" cy="16" r="5" fill={s.boot?'#51ffb9':'#7c90aa'}/>
    </g>
  </svg>
}


function Materials() {
  return (
    <defs>
      {[['rigSteel','#9bacc3','#455873','#1b2639'],['rigGlow','#5effd8','#44a9ff','#b18aff'],['rigSilver','#fff','#b5cbdf','#e4efff'],['rigFrame','#445876','#1c2a42','#0b1324']].map(([id,a,b,c])=>
        <linearGradient id={id} key={id} x2="1" y2="1"><stop stopColor={a}/><stop offset=".55" stopColor={b}/><stop offset="1" stopColor={c}/></linearGradient>)}
      <pattern id="rigPins" width="4" height="4" patternUnits="userSpaceOnUse"><rect width="4" height="4" fill="#202937"/><circle cx="2" cy="2" r="1" fill="#c8aa74"/></pattern>
      <pattern id="rigGrid" width="6" height="6" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.6" fill="#91adcb" opacity=".33"/></pattern>
    </defs>
  )
}

// Coordinate system shared by the installed components and the accessible slot controls.
export const mounts = [[132,132,426,426],[282,212,114,128],[450,154,20,226],
  [244,362,178,36],[246,180,188,188],[100,630,302,126]]
export function ShopParts({s}) {
  return <svg aria-hidden="true" viewBox="0 0 900 900">
    <Materials/>
    {s.order.includes(5) && s.order.includes(0) && repeat(4,i=>
      <path d={`M534 ${251+i*12} Q${610+i*10} 258 ${562+i*7} 417 T360 706`}
        stroke={i%2?'#121725':'#405268'} strokeWidth="10" fill="none"/>)}
    {mounts.map(([x,y],i)=>s.order.includes(i) &&
      <g key={i} transform={`translate(${x} ${y}) scale(2)`}>
        <Part i={i} name={s[i]} boot={s.boot}/>
      </g>)}
  </svg>
}
