// Each assignment is frozen with the attempt. Its key never enters the game view.
export function supportChallenge(view, pick) {
  const tag = pick(['21','34','46','58'])
  const jobs = []
  const key = {}
  function job(title, task, expected) {
    key[jobs.length] = expected
    jobs.push({title,task})
  }
  switch (view.id) {
    case 'h11': {
      const size = pick([160,180,200])
      job('Region','Set the region to India and the keyboard to US English.',{region:'India',layout:'US'})
      job('Edition','The office has a Windows 11 Pro licence. Select the matching edition.',{edition:'Windows 11 Pro'})
      job('Setup type','Install a fresh copy on a new computer. There is no previous OS.',{type:'Custom'})
      job('Partition','On Disk 0, create a '+size+' GB system partition. Leave the remaining space unallocated and keep the backup disk intact.',{disk:'Disk 0',size:String(size)})
      job('Install','Name the computer LAB-'+tag+' and finish the simulated installation.',{name:'LAB-'+tag})
      break
    }
    case 'h12': {
      const folder = pick(['Reports','Invoices','Training'])
      view.folder=folder
      job('Computer name','Display the name of this computer.',{cmd:'hostname'})
      job('Network','Display the IPv4 configuration of the network adapter.',{cmd:'ipconfig'})
      job('Files','List the files and folders in the current directory.',{cmd:'dir'})
      job('New folder','Create a folder named '+folder+' here.',{cmd:'mkdir '+folder.toLowerCase()})
      job('Change directory','Enter the '+folder+' folder using its relative name.',{cmd:'cd '+folder.toLowerCase()})
      break
    }
    case 'h13': {
      view.user='trainee'+tag
      view.ticket=pick(['Blue','Amber','Green'])
      job('Local user','Create '+view.user+' as a Standard user with the temporary lab password.',{user:view.user,role:'Standard'})
      job('Change password','Change the temporary password using the '+view.ticket+' lab password card.',{card:view.ticket})
      job('Folder access','Give '+view.user+' read-only access to Training. Keep Finance private.',{training:'Read',finance:'No access'})
      break
    }
    case 'h14':
      job('Slow PC','The desktop responds slowly after sign-in. Stop the optional high-impact app from launching. Keep security and sync active.',{updater:false,security:true,sync:true})
      job('No sound','Sound is going to a disconnected headset. Use the built-in speakers at 50% volume with mute off.',{output:'Speakers',mute:false,volume:'50'})
      job('Startup loop','A USB drive is taking priority over the installed OS. Select the internal Windows boot entry and restart.',{boot:'Windows Boot Manager'})
      job('Missing file','Recover Budget.xlsx from the Recycle Bin. Keep the other files in the bin.',{budget:true,photo:false,notes:false})
      break
    case 'h15':
      view.user='staff'+tag
      view.app=pick(['LibreOffice','PDF Reader'])
      view.address='192.168.10.'+tag
      job('System','Rename this computer OFFICE-'+tag+'.',{name:'OFFICE-'+tag})
      job('Accounts','Create the local account '+view.user+' with Standard privileges.',{user:view.user,role:'Standard'})
      job('Software','Install '+view.app+' from the approved software catalogue.',{app:view.app})
      job('Desktop','Create a desktop shortcut for '+view.app+'.',{target:view.app})
      job('Shared folder','Allow '+view.user+' to modify the Projects folder.',{folder:'Projects',permission:'Modify'})
      job('Printer','Add Reception Laser and make it the default printer.',{device:'Reception Laser',primary:true})
      job('Ethernet','Set a manual IPv4 address of '+view.address+' with mask 255.255.255.0 and gateway 192.168.10.1.',{mode:'Manual',ip:view.address,mask:'255.255.255.0',gateway:'192.168.10.1'})
      key[7]={verify:true}
      break
    default: throw Error('Unknown support activity')
  }
  return {view:{...view,activity:'it-support',jobs,count:Object.keys(key).length},key}
}

export function checkSupport({view,key}, state) {
  const valid=view.jobs.map((_,i)=>{
    const row=state[i], expected=key[i]
    if (!row || typeof row!=='object' || Array.isArray(row)) return false
    return Object.entries(expected).every(([k,value])=>{
      const actual=row[k]
      return typeof value==='string' ? typeof actual==='string' && actual.trim().toLowerCase()===value.toLowerCase() : actual===value
    })
  })
  if (view.id==='h12') return valid.map((_,i)=>valid.slice(0,i+1).every(Boolean))
  if (view.id==='h13') return valid.map(ok=>ok && valid[0])
  if (view.id==='h15') {
    valid[3] &&= valid[2]
    valid[4] &&= valid[1]
    const verified=valid.every(Boolean) && state[7]?.verify===true
    return [...valid.flatMap(ok=>Array(4).fill(ok)),verified,verified]
  }
  return valid
}
