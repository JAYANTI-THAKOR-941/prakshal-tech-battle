import {useState} from 'react'
import {Check, ArrowRight, ArrowLeft, Monitor, HardDrive, Globe2, UserRound, ShieldCheck, KeyRound, FolderLock, Terminal, Laptop, Layers, Download, RefreshCw, CircleCheck, Network, AppWindow, MousePointer2, Printer, Folder, X, Cpu, Volume2, Power, Trash2, FileText, ArchiveRestore, Wifi, BatteryFull, Settings, ChevronRight, Package, Wrench} from 'lucide-react'
import './support.css'

function WindowsMark() {
  return <span className="it-mark" aria-hidden="true"><i/><i/><i/><i/></span>
}
function AppTitle({Icon,children,info}) {
  return <div className="it-title"><b><Icon/>{children}</b><span>{info}</span></div>
}
function Input({label,value,update,...props}) {
  return <label>{label}<input required value={value??''} maxLength={32} autoComplete="off" onChange={e=>update(e.target.value)} {...props}/></label>
}
function Select({label,items,value,update}) {
  return <label>{label}<select required value={value??''} onChange={e=>update(e.target.value)}>
    <option value="" disabled>Select an option</option>
    {items.map(x=><option key={x}>{x}</option>)}
  </select></label>
}
function Switch({label,value,update,detail}) {
  return <button className="it-toggle" type="button" role="switch" aria-label={label} aria-checked={value} onClick={()=>update(!value)}>
    <span>{label}<small>{detail}</small></span><i/>
  </button>
}
function Options({values,value,update}) {
  return <div className="it-options">{values.map(([name,detail,Icon])=>
    <button type="button" key={name} aria-label={name} aria-pressed={value===name} onClick={()=>update(name)}>
      <Icon/><span>{name}<small>{detail}</small></span>{value===name?<CircleCheck/>:<i/>}
    </button>)}</div>
}
function fields(row,change) {
  return k=>({value:row[k],update:value=>change({...row,[k]:value})})
}
const setupIcons=[Globe2,Layers,Download,HardDrive,Monitor]
function Setup({v,s,set,preview}) {
  const [step,jump]=useState(()=>{const i=v.jobs.findIndex((_,n)=>!s[n]);return i<0?5:i})
  const [draft,edit]=useState({})
  const row=draft[step]||s[step]||{}
  const field=fields(row,r=>edit({...draft,[step]:r}))
  const job=v.jobs[step]
  const Icon=setupIcons[step]||CircleCheck
  const size=Number(row.size)
  const titles=['Language and region','Select an edition','Installation type','Where should Windows go?','Name your device']
  return <div className="it-setup">
    <div className="it-band"><WindowsMark/><b>Windows 11 Setup</b><span>Virtual machine</span></div>
    <div className="it-wizard">
      <div className="it-steps">{v.jobs.map((j,i)=><button key={i} disabled={i>0&&!s[i-1]} aria-current={i===step?'step':undefined}
        onClick={()=>jump(i)}><i>{s[i]?<Check/>:i+1}</i>{j.title}</button>)}</div>
      {job?<form key={step} onSubmit={e=>{e.preventDefault();set({...s,[step]:row});jump(step+1)}}>
        <Icon className="it-big"/><h2>{titles[step]}</h2><p>{job.task}</p>
        {step===0&&<><Select label="Country or region" items={['Australia','India','United Kingdom']} {...field('region')}/>
          <Select label="Keyboard layout" items={['United Kingdom','US','United States-International']} {...field('layout')}/></>}
        {step===1&&<Options values={[['Windows 11 Home','Personal devices',Laptop],['Windows 11 Pro','Business devices',Monitor],['Windows 11 Education','Campus devices',Layers]]} {...field('edition')}/>}
        {step===2&&<Options values={[['Upgrade','Keep existing apps and files',RefreshCw],['Custom','Install Windows only',Download]]} {...field('type')}/>}
        {step===3&&<>
          <Options values={[['Disk 0','512 GB SSD · Unallocated',HardDrive],['Disk 1','1 TB HDD · Backup',HardDrive]]} {...field('disk')}/>
          {row.disk==='Disk 1'?<p className="it-issue">Backup protected. Select the empty SSD.</p>:<>
            <Input type="number" min="1" max="512" label="New partition size (GB)" {...field('size')}/>
            <div className="it-partition"><i style={{width:Math.min(100,Math.max(0,size/5.12||0))+'%'}}/></div>
            <small>{size>0&&size<=512?size+' GB system · '+(512-size)+' GB unallocated':'512 GB available'}</small>
          </>}
        </>}
        {step===4&&<><Input label="Device name" {...field('name')}/><p className="it-tip">{s[1].edition} · {s[3].size} GB · {s[2].type}</p></>}
        <div className="it-actions"><button type="button" disabled={step===0} onClick={()=>jump(step-1)}><ArrowLeft/> Back</button>
        <button className="it-primary" disabled={!Object.values(row).length || (step===3&&row.disk!=='Disk 0')}>{step===4?'Install Windows':'Next'} <ArrowRight/></button></div>
      </form>:<div className="it-finish"><WindowsMark/><h2>Installation complete</h2><p>{s[4].name} · {s[1].edition}</p>
        <p>{preview?'Practice complete.':'Review your settings or submit this mission.'}</p><button onClick={()=>jump(0)}>Review settings</button></div>}
    </div>
  </div>
}

// Only these simulated commands are interpreted. No host processes or filesystem calls.
function Console({v,s,set}) {
  const [line,type]=useState('')
  const [note,feedback]=useState('')
  const at=v.jobs.findIndex((_,i)=>!s[i])
  const folder=v.folder.toLowerCase()
  const expected=['hostname','ipconfig','dir','mkdir '+folder,'cd '+folder]
  const path='C:\\Lab'
  const answers=['PTB-DESKTOP','Ethernet adapter\nIPv4 Address . . . 192.168.10.24\nSubnet Mask  . . . 255.255.255.0\nDefault Gateway  . 192.168.10.1','Directory of '+path+'\n<DIR>   Documents\n        Order.txt','', '']
  function run(e){
    e.preventDefault()
    const cmd=line.trim().toLowerCase().replace(/\s+/g,' ').replace(/^md /,'mkdir ').replace(/^chdir /,'cd ').replace(/^ipconfig \/all$/,'ipconfig')
    type('')
    if(cmd==='help') return feedback('dir   ·   cd <folder>   ·   hostname   ·   mkdir <folder>   ·   ipconfig')
    if(cmd!==expected[at]) return feedback('Task pending. Check the command and its arguments, or enter help.')
    set({...s,[at]:{cmd}})
    feedback('')
  }
  return <div className="it-cmd">
    <AppTitle Icon={Terminal} info="Local simulation">Command Prompt</AppTitle>
    <div className="it-split"><div className="it-list">{v.jobs.map((job,i)=>
      <div key={i} aria-current={at===i?'step':undefined}><i>{s[i]?<Check/>:i+1}</i><span>{job.title}<small>{job.task}</small></span></div>)}</div>
      <div className="it-shell">
        <div className="it-code">Prakshal Lab [Windows 11]<br/>Type help for supported commands.</div>
        {v.jobs.map((_,i)=>s[i]&&<div key={i} className="it-code">{path}&gt; <b>{s[i].cmd}</b>{answers[i]&&<pre>{answers[i]}</pre>}</div>)}
        <div role="status">{note}</div>
        {at<0?<div className="it-code">{path}&#92;{v.folder}&gt;<br/><b>All five tasks completed.</b></div>:
          <form onSubmit={run}><label><span>{path}&gt;</span><input aria-label="Command" spellCheck={false} autoCapitalize="none" autoComplete="off" value={line} maxLength={64} onChange={e=>type(e.target.value)}/></label><button>Run</button></form>}
      </div>
    </div>
  </div>
}
const accountIcons=[UserRound,KeyRound,FolderLock]
const permissions=['No access','Read','Modify','Full control']
function AccountFields({field}) {
  return <><Input label="User name" {...field('user')}/><Select label="Account type" items={['Administrator','Standard']} {...field('role')}/></>
}
function Accounts({v,s,set}) {
  const [step,go]=useState(!s[0]?0:!s[1]?1:2)
  const [draft,edit]=useState({})
  const row=draft[step]||s[step]||{}
  const field=fields(row,r=>edit({...draft,[step]:r}))
  return <div className="it-app">
    <AppTitle Icon={Settings} info="Local computer">Accounts</AppTitle>
    <div className="it-split">
      <div className="it-list">
        <div className="it-profile"><UserRound/><span>{s[0]?.user||'New account'}<small>{s[0]?.role||'Local users'}</small></span></div>
        {v.jobs.map((job,i)=>{const Icon=accountIcons[i];return <button key={i} disabled={i>0&&!s[i-1]} aria-current={step===i?'step':undefined} onClick={()=>go(i)}>
          <Icon/>{job.title}{s[i]&&<Check/>}</button>})}
      </div>
      <form key={step} onSubmit={e=>{
        e.preventDefault()
        if(step===0 && (s[0]?.user!==row.user || s[0]?.role!==row.role)) {set({0:row});edit({})}
        else set({...s,[step]:row})
        go(Math.min(2,step+1))
      }}>
        <h2>{v.jobs[step].title}</h2><p>{v.jobs[step].task}</p>
        {step===0&&<><AccountFields field={field}/><p className="it-tip">A temporary lab password is assigned automatically.</p></>}
        {step===1&&<>
          <p className="it-tip">Use the supplied training cards only. No personal password is required.</p>
          <Options values={['Amber','Green','Blue'].map((c,i)=>[c,'Practice password · Lab-'+[74,39,52][i],KeyRound])} {...field('card')}/>
        </>}
        {step===2&&['Training','Finance'].map(f=><Select key={f} label={f+' folder'} items={permissions} {...field(f.toLowerCase())}/>)}
        <button className="it-primary" disabled={step===1&&!row.card}>{['Create user','Change password','Apply permissions'][step]}</button>
        {step===2&&s[2]&&<p className="it-good" role="status">Permissions saved for {s[0].user}.</p>}
      </form>
    </div>
  </div>
}

const faults=[
  {icon:Cpu,app:'Startup apps',data:'Last sign-in took 96 seconds',defaults:{updater:true,security:true,sync:true}},
  {icon:Volume2,app:'Sound',data:'Headset disconnected · Speakers available',defaults:{output:'Headset',mute:true,volume:'0'}},
  {icon:Power,app:'Boot options',data:'First device is USB · System drive detected',defaults:{boot:'USB Storage'}},
  {icon:Trash2,app:'Recycle Bin',data:'Three deleted items · Original location is Documents',defaults:{budget:false,photo:false,notes:false}},
]
function Troubleshoot({v,s,set,test}) {
  const [step,go]=useState(Math.max(0,v.jobs.findIndex((_,i)=>!s[i])))
  const [draft,edit]=useState({})
  const [pending,wait]=useState(false)
  const [error,warn]=useState('')
  const fault=faults[step], Icon=fault.icon
  const row=draft[step]||s[step]||fault.defaults
  const field=fields(row,r=>{
    edit({...draft,[step]:r});warn('')
    if(s[step]){const next={...s};delete next[step];set(next)}
  })
  async function repair(e) {
    e.preventDefault()
    wait(true);warn('')
    try {
      const next={...s,[step]:row}
      const {review}=await test(next)
      if(review[step]) set(next)
      else warn('Retest failed. Compare the settings with the ticket and try again.')
    } catch {warn('Retest unavailable. Retry when connected.')}
    finally {wait(false)}
  }
  return <div className="it-app">
    <AppTitle Icon={Wrench} info={v.jobs.filter((_,i)=>s[i]).length+' / 4 resolved'}>Support desk</AppTitle>
    <div className="it-split">
      <div className="it-list">{v.jobs.map((j,i)=>{
        const Item=faults[i].icon
        return <button key={i} aria-label={j.title} disabled={pending} aria-current={step===i?'step':undefined} onClick={()=>{go(i);warn('')}}>
          <Item/><span>{j.title}<small>{s[i]?'Resolved':'Ticket 0'+(i+1)}</small></span>{s[i]&&<Check/>}</button>
      })}</div>
      <form onSubmit={repair} key={step}>
        <Icon className="it-big"/><h2>{fault.app}</h2><p>{v.jobs[step].task}</p>
        <p className="it-tip">{fault.data}</p>
        <fieldset disabled={pending}>
          {step===0&&<>
            <Switch label="Media updater" detail="Optional · High impact" {...field('updater')}/>
            <Switch label="Windows Security" detail="Required · Low impact" {...field('security')}/>
            <Switch label="Office sync" detail="Required · Low impact" {...field('sync')}/>
          </>}
          {step===1&&<>
            <Select label="Output device" items={['Headset','Speakers','HDMI']} {...field('output')}/>
            <Switch label="Mute" {...field('mute')}/>
            <label>Volume · {row.volume}%<input aria-label="Volume" type="range" min="0" max="100" step="10" value={row.volume} onChange={e=>field('volume').update(e.target.value)}/></label>
          </>}
          {step===2&&<Options values={[['USB Storage','Removable media',HardDrive],['Windows Boot Manager','Internal NVMe',Laptop],['Network PXE','Ethernet adapter',Network]]} {...field('boot')}/>}
          {step===3&&[['budget','Budget.xlsx'],['photo','Workshop.jpg'],['notes','Notes.txt']].map(([id,file])=>
            <button type="button" className="it-file" key={id} aria-label={(row[id]?'Undo ':'Restore ')+file} onClick={()=>field(id).update(!row[id])}>
              <FileText/>{file}<span><ArchiveRestore/>{row[id]?'Undo':'Restore'}</span>
            </button>)}
        </fieldset>
        {error&&<div className="it-issue" role="alert">{error}</div>}
        {s[step]?<div className="it-good" role="status">Retest passed · Ticket resolved</div>:
          <button className="it-primary" disabled={pending}>{pending?'Testing…':step===2?'Restart & test':'Apply & test'}</button>}
      </form>
    </div>
  </div>
}
const apps=[Monitor,UserRound,Package,MousePointer2,Folder,Printer,Network]
const officeActions=['Rename PC','Create user','Install','Create shortcut','Apply permissions','Add printer','Save network']
function OfficeForm({v,s,index:i,save,close}) {
  const [row,change]=useState(s[i]||[{}, {}, {}, {}, {}, {primary:false},{mode:'Automatic'}][i])
  const field=fields(row,change)
  const Icon=apps[i]
  const job=v.jobs[i]
  const blocked=i===3&&!s[2]?'Install the required software first.':i===4&&!s[1]?'Create the staff account first.':''
  return <form className="it-window" onSubmit={e=>{e.preventDefault();save(row)}}>
    <div className="it-row"><Icon className="it-big"/><button type="button" aria-label="Close window" onClick={close}><X/></button></div>
    <h2>{job.title}</h2><p>{job.task}</p>
    {blocked?<div className="it-issue">{blocked}</div>:<>
      {i===0&&<Input label="Device name" {...field('name')}/>}
      {i===1&&<AccountFields field={field}/>}
      {i===2&&<Options values={[['LibreOffice','Office suite',FileText],['PDF Reader','Document viewer',AppWindow],['Media Player','Audio and video',Volume2]]} {...field('app')}/>}
      {i===3&&<Select label="Shortcut target" items={[s[2].app,'Calculator','Notepad']} {...field('target')}/>}
      {i===4&&<><p className="it-tip">User · {s[1].user}</p>
        <Select label="Folder" items={['Documents','Projects','Finance']} {...field('folder')}/>
        <Select label="Access level" items={permissions} {...field('permission')}/></>}
      {i===5&&<><Select label="Available printers" items={['Accounts Laser','Reception Laser','Microsoft Print to PDF']} {...field('device')}/>
        <Switch label="Set as default" {...field('primary')}/></>}
      {i===6&&<>
        <Select label="IP assignment" items={['Automatic','Manual']} {...field('mode')}/>
        {row.mode==='Manual'&&[['ip','IPv4 address'],['mask','Subnet mask'],['gateway','Gateway']].map(([k,label])=>
          <Input key={k} label={label} inputMode="decimal" pattern="[0-9]+[.][0-9]+[.][0-9]+[.][0-9]+" {...field(k)}/>)}
      </>}
      <button disabled={i===2&&!row.app} className="it-primary">{officeActions[i]}</button>
    </>}
  </form>
}
function Office({v,s,set,test}) {
  const [open,launch]=useState(null)
  const [pending,wait]=useState(false)
  const [report,review]=useState(null)
  const [error,warn]=useState('')
  const count=v.jobs.filter((_,i)=>s[i]).length
  function save(row){
    const next={...s,[open]:row}
    if(open===2&&row.app!==s[2]?.app) delete next[3]
    if(open===1&&row.user!==s[1]?.user) delete next[4]
    delete next[7]
    review(report ? report.map((ok,i)=>i===open?null:ok) : null);warn('');set(next);launch(null)
  }
  async function verify(){
    const next={...s,7:{verify:true}}
    wait(true);warn('')
    try{
      const result=await test(next)
      if(!Array.isArray(result.review)) throw Error()
      review(result.review)
      if(result.ok) set(next)
      else warn('Reopen the highlighted items, correct them and verify again.')
    } catch {warn('Verification unavailable. Check your connection and retry.')}
    finally {wait(false)}
  }
  return <div className="it-office">
    <div className="it-wall">
      <div className="it-icons">{v.jobs.map((job,i)=>{
        const Icon=apps[i]
        return <button key={i} aria-label={'Open '+job.title} disabled={pending||open!==null} onClick={()=>launch(i)}><Icon/>{job.title}</button>
      })}{s[3]&&<div className="it-shortcut"><AppWindow/>{s[3].target}</div>}</div>
      {open!==null?<OfficeForm {...{v,s,index:open,save}} close={()=>launch(null)}/>:<div className="it-window">
        <div className="it-row"><b>Office setup</b><small>{count} / 7 saved</small></div>
        <p>Open an app or a request to configure the workstation.</p>
        {v.jobs.map((job,i)=><button key={i} className={'it-request '+(report?.[i]===false?'it-failed':'')} disabled={pending} onClick={()=>launch(i)}>
          {report?.[i]===false?<X/>:s[i]?<Check/>:<i/>}<span>{job.title}</span><ChevronRight/>
        </button>)}
        {error&&<div className="it-issue" role="alert">{error}</div>}
        {s[7]?<div className="it-good" role="status">All checks passed. Ready to submit.</div>:
          <button className="it-primary" disabled={count<7||pending} onClick={verify}><ShieldCheck/>{pending?'Checking…':'Verify workstation'}</button>}
      </div>}
    </div>
    <div className="it-bar"><b>{s[0]?.name||'DESKTOP-01'}</b><WindowsMark/><span><Wifi/><Volume2/><BatteryFull/></span></div>
  </div>
}
export default function Support(props) {
  const Task={h11:Setup,h12:Console,h13:Accounts,h14:Troubleshoot,h15:Office}[props.v.id]
  return <div className="it-lab"><Task {...props}/></div>
}
