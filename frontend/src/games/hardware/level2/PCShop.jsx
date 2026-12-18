import { useRef, useState } from 'react'
import { ArrowRight, Check, ShoppingCart, Power, GripVertical, ScanLine, Wallet, X, Info, RotateCcw } from 'lucide-react'
import { ShopParts, mounts } from './IntelTower'
import './pc-shop.css'

const cash = n => '₹' + n.toLocaleString('en-IN')
const labels = ['Board','CPU','RAM','SSD','Cooler','PSU','Case']
const spots = ['Board tray','Socket','A2','M.2','CPU fan','PSU bay']
const field = i => i === 6 ? 'chassis' : i

function Photo({i,name}) {
  if (i===6) return <img className={name==='Air Mini'?'ws-basic':''} src="/images/games/air-mini.webp" alt=""/>
  if (i===3 && name.includes('NVMe')) return <div className="ws-drive"><b>NVMe</b><span>{name.split(' ')[0]} GB</span></div>
  const tile = [2,0,1,4,8,6][i]
  return <div aria-hidden="true" className="ws-product" style={{
    backgroundPosition: (tile%4)*100/3+'% '+Math.floor(tile/4)*100/3+'%',
    scale: name.includes('Mobile') ? '.68' : '1',
  }}/>
}
function Cabinet({s,v,pick,place}) {
  const has = i => s.order.includes(i)
  const ready = i => i===5 || (i===0 ? !has(0) : has(0) && (i!==4 || has(1)))
  return <div className={'ws-case '+(s.chassis==='Air Mini'?'ws-plain':'')}>
    <img src="/images/games/air-mini.webp" alt="Open cabinet with mounting positions" draggable={false}/>
    <ShopParts s={s}/>
    {mounts.map(([x,y,w,h],i)=>{
      if (!ready(i) || has(i)) return null
      const width=i===4?126:Math.max(106,w), height=i===4?116:Math.max(86,h)
      return <button key={i} className={'ws-slot '+(pick===i?'ws-target':'')}
        style={{left:(x+(w-width)/2)/9+'%',top:(y+(h-height)/2)/9+'%',width:width/9+'%',height:height/9+'%'}}
        aria-label={'Fit '+v.build[i].title}
        onClick={()=>place(pick,i)}
        data-mount={i}>
        <span>{spots[i]}</span>
      </button>
    })}
  </div>
}
export default function PCShop({v,s,set,test,preview}) {
  const groups = [...v.build,{title:'Cabinet',products:v.cases,hint:'Both cases fit a micro-ATX board and ATX power supply.'}]
  const cart = groups.map((row,i)=>row.products.find(p=>p.name===s[field(i)]))
  const count = cart.filter(Boolean).length
  const total = cart.reduce((sum,p)=>sum+(p?.price||0),0)
  const left = v.budget-total
  const [tab,browse] = useState(0)
  const [tip,help] = useState(false)
  const [pick,select] = useState(null)
  const [notice,tell] = useState(null)
  const [busy,wait] = useState(false)
  const [starting,start] = useState(false)
  const [returning,confirmReturn] = useState(false)
  const drag=useRef(null)
  const skipClick=useRef(false)
  const [ghost,move]=useState(null)
  const order = s.order || []
  const done = order.length===6
  const warn = text => tell({text,bad:true})
  function visit(i) {browse(i);help(false);tell(null)}
  function add(p) {
    const next = {...s,[field(tab)]:p.name}
    set(next)
    const empty=groups.findIndex((_,i)=>!next[field(i)])
    visit(empty<0?tab:empty)
  }
  async function buy() {
    if (count<7 || left<0) return
    wait(true)
    try {
      const next={...s,purchased:true,order:[],inspect:false,boot:false}
      const {review}=await test({...next,inspect:true})
      if (!Array.isArray(review) || review.length!==6) throw Error()
      const wrong=review.indexOf(false)
      if (wrong>=0) {
        visit(wrong)
        warn(cart[wrong].name+' needs replacing. '+groups[wrong].hint)
      } else {set(next); tell(null);select(null)}
    } catch {warn('Shop check unavailable. Please try again.')}
    finally {wait(false)}
  }
  function place(i,slot) {
    if (i==null) return warn('Select a component first, then tap its mounting point.')
    if (order.includes(i)) return
    if (slot!==i) return warn(labels[i]+' does not fit here. Try the '+spots[i]+' position.')
    set({...s,order:[...order,i]})
    select(null)
    tell({text:cart[i].name+' installed.'})
  }
  function choose(i) {
    if (i!==0 && i!==5 && !order.includes(0)) return warn('Mount the motherboard first.')
    if (i===4 && !order.includes(1)) return warn('Fit the processor before the cooler.')
    tell(null)
    select(i)
  }
  function begin(e,i) {
    if (!e.isPrimary || e.button!==0) return
    skipClick.current=false
    drag.current={x:e.clientX,y:e.clientY,i,id:e.pointerId}
    e.currentTarget.setPointerCapture(e.pointerId)
  }
  function track(e) {
    const d=drag.current
    if (!d || e.pointerId!==d.id) return
    if (!d.moved && Math.hypot(d.x-e.clientX,d.y-e.clientY)<6) return
    if (!d.moved) {d.moved=true; choose(d.i)}
    move({i:d.i,x:e.clientX,y:e.clientY})
  }
  function end(e) {
    const d=drag.current
    if (!d || e.pointerId!==d.id) return
    drag.current=null
    move(null)
    if (!d.moved || e.type!=='pointerup') return
    skipClick.current=true
    const slot=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-mount]')
    if (slot && e.currentTarget.closest('.ws-desk').contains(slot)) place(d.i,Number(slot.dataset.mount))
    else warn('Drop the part on a marked slot or tap the slot to fit it.')
  }
  async function inspect() {
    wait(true)
    try {
      const {review,ok}=await test({...s,inspect:true,boot:true})
      if (!review?.every(Boolean) || (!preview && !ok)) throw Error()
      set({...s,inspect:true})
      tell({text:'Inspection passed. Power and fan cables connected.'})
    } catch {warn('Inspection failed. Check the installation and retry.')}
    finally {wait(false)}
  }
  function power() {
    set({...s,boot:true})
    tell(null)
    start(true)
  }
  const msg=notice && <div role="status" className={notice.bad?'ws-red':'ws-green'}>{notice.text}</div>
  return <div className="ws-lab">
    <div className="ws-head">
      <div><small>{s.boot?'03 / Startup':s.purchased?'02 / Workbench':'01 / Virtual shop'}</small>
        <h2>{s.boot?'System online':s.purchased?'Assemble the PC':'Build to budget'}</h2></div>
      <div className="ws-budget"><small><Wallet size={15}/> {left<0?'Over budget':'Remaining'}</small>
        <b className={left<0?'ws-over':''}>{cash(Math.abs(left))}</b>
        <progress max={v.budget} value={total}/></div>
    </div>
    {!s.purchased ? <>
      <div className="ws-brief"><b>Customer order</b> Core i5-12400 with graphics · 8 GB DDR5 · 512 GB NVMe · ATX 450 W or higher</div>
      <div className="ws-nav">{groups.map((row,i)=>
        <button disabled={busy} key={row.title} onClick={()=>visit(i)} aria-pressed={tab===i}>
          {cart[i]?<Check/>:<span>{i+1}</span>}{labels[i]}</button>)}</div>
      <div className="ws-line"><h3>{groups[tab].title}</h3>
        <button onClick={()=>help(!tip)} aria-expanded={tip}><Info/> Buying tip</button></div>
      {tip && <p className="ws-tip">{groups[tab].hint}</p>}
      {msg}
      <div className="ws-cards">{groups[tab].products.map(p=>{
        const active=cart[tab]===p
        return <button key={p.name} className="ws-card" aria-label={'Add '+p.name} aria-pressed={active} disabled={busy} onClick={()=>add(p)}>
          <div className="ws-photo"><Photo i={tab} name={p.name}/></div>
          <div><b>{p.name}</b><small>{p.spec || (p.name==='Air Mini'?'Micro-ATX · Standard':'Micro-ATX · RGB')}</small></div>
          <div className="ws-price">{cash(p.price)}<span>{active?'Added':cart[tab]?'Swap':'Add +'}</span></div>
        </button>
      })}</div>
      <div className="ws-cart">
        <div className="ws-line"><b><ShoppingCart/> Cart · {count}/7</b><b>{cash(total)} / {cash(v.budget)}</b></div>
        {count>0 && <div className="ws-items">{cart.map((p,i)=>p&&<div key={i}>
          <button disabled={busy} onClick={()=>visit(i)}>{p.name} · {cash(p.price)}</button>
          <button aria-label={'Remove '+p.name} disabled={busy} onClick={()=>{const next={...s};delete next[field(i)];set(next);visit(i)}}><X/></button>
        </div>)}</div>}
        <div className="ws-bottom"><small>{left<0?'Swap a part to save '+cash(-left):'Virtual prices only · No real payment'}</small>
          <button className="ws-primary" disabled={busy||count<7||left<0} onClick={buy}>{busy?'Checking…':'Buy & assemble'} <ArrowRight/></button></div>
      </div>
    </> : <>
      <div className="ws-line"><b>{s.chassis} · {cash(total)}</b>
        {!s.boot && <button disabled={busy} onClick={()=>confirmReturn(!returning)}><RotateCcw/> Edit cart</button>}</div>
      {returning && <div className="ws-line ws-tip">Return parts and restart assembly?
        <button onClick={()=>{set({...s,purchased:false,order:[],inspect:false,boot:false});select(null);visit(0);confirmReturn(false)}}>Return parts</button>
        <button onClick={()=>confirmReturn(false)}>Cancel</button></div>}
      {ghost && <div aria-hidden="true" className="ws-ghost" style={{left:ghost.x,top:ghost.y}}>{s[ghost.i]}</div>}
      <div className="ws-desk">
        <Cabinet {...{s,v,pick,place}}/>
        <div className="ws-tray">
          {s.boot ? <div className="pc-success">
            <div className="ws-screen">{starting?<div className="ws-boot" onAnimationEnd={()=>start(false)}><i/>Starting Windows</div>:<><Check size={32}/>Windows ready</>}</div>
            <h3>POST passed</h3><p>Core i5-12400 · 8 GB DDR5 · 512 GB NVMe</p>
            <b>{cash(left)} saved</b><p>{preview?'Practice build complete.':'Submit your build to finish.'}</p>
          </div> : <>
            <h3>Parts tray · {order.length}/6 fitted</h3>
            <p>{done?'All parts fitted. Cabling is automatic.':'Drag a part to the case or tap the part and its slot.'}</p>
            <div className="ws-tools">{v.build.map((row,i)=>{
              const fitted=order.includes(i)
              return <button key={i} disabled={fitted} aria-pressed={pick===i}
                aria-label={'Pick '+s[i]} onClick={e=>{if(!skipClick.current || e.detail===0) choose(i)}}
                onPointerDown={e=>begin(e,i)} onPointerMove={track} onPointerUp={end}
                onPointerCancel={end} onLostPointerCapture={end}>
                <Photo i={i} name={s[i]}/><span>{s[i]}</span>{fitted?<Check/>:<GripVertical/>}
              </button>
            })}</div>
            {msg}
            {done && <button disabled={busy} className="ws-primary" onClick={s.inspect?power:inspect}>
              {s.inspect?<><Power/> Start PC</>:<><ScanLine/>{busy?'Checking…':'Inspect build'}</>}
            </button>}
          </>}
        </div>
      </div>
    </>}
  </div>
}
