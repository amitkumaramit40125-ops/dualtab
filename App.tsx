import {useEffect,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import {QRCodeSVG} from 'qrcode.react'
import {useRoom,Role} from './useRoom'
import Player,{Source} from './Player'
import Scanner from './Scanner'
import {youtubeId} from './media'
import './index.css'
const invite=new URLSearchParams(location.search).get('join')?.toUpperCase()??''
function App(){
  const [screen,setScreen]=useState(invite?'room':'welcome'),[role,setRole]=useState<Role|null>(invite?'guest':null)
  const [code,setCode]=useState(invite),[typed,setTyped]=useState(''),[link,setLink]=useState(''),[scan,setScan]=useState(false)
  const [source,setSource]=useState<Source|null>(null),[file,setFile]=useState<{url:string;name:string;size:number}>()
  const inbox=useRef<(m:any)=>void>(()=>{})
  const room=useRoom(role,code,m=>{
    if(role==='guest'&&m.t==='state'&&JSON.stringify(m.src)!==JSON.stringify(source))setSource(m.src)
    inbox.current(m)})
  useEffect(()=>()=>{if(file)URL.revokeObjectURL(file.url)},[file])
  const create=()=>{const a='ABCDEFGHJKMNPQRSTUVWXYZ23456789';setCode([...crypto.getRandomValues(new Uint8Array(6))].map(n=>a[n%a.length]).join(''));setRole('host');setScreen('room')}
  const join=(c:string)=>{const v=(c.match(/join=(\w{6})/)?.[1]??c).trim().toUpperCase();if(v.length!==6)return;setCode(v);setRole('guest');setScan(false)}
  const pick=(e:React.ChangeEvent<HTMLInputElement>)=>{const f=e.target.files?.[0];if(!f)return
    setFile({url:URL.createObjectURL(f),name:f.name,size:f.size})
    if(role==='host')setSource({kind:'file',name:f.name,size:f.size});setScreen('player')}
  if(screen==='player'&&source)return <Player role={role!} room={room} source={source} url={file?.url} inbox={inbox} back={()=>setScreen('source')}/>
  const mismatch=role==='guest'&&file&&source?.kind==='file'&&file.size!==source.size
  return(<main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 p-6">
    {screen==='welcome'&&<>
      <div className="flex gap-1" aria-hidden><div className="go h-28 flex-1 rounded-l-3xl"/><div className="go h-28 flex-1 rounded-r-3xl"/></div>
      <h1 className="text-4xl font-bold">DualTab</h1><p className="text-violet-200">Two phones, one big screen.</p>
      <button className="btn go" onClick={()=>setScreen('room')}>Get started</button>
      <button className="btn" onClick={()=>setScreen('help')}>Settings and help</button></>}
    {screen==='room'&&<>
      {!role&&<><button className="btn go" onClick={create}>Create Room (left phone)</button>
        <input className="field uppercase" placeholder="6-character room code" maxLength={6} value={typed} onChange={e=>setTyped(e.target.value)}/>
        <button className="btn" onClick={()=>join(typed)}>Join Room</button>
        <button className="btn" onClick={()=>setScan(true)}>Scan QR code</button>
        {scan&&<Scanner found={join}/>}</>}
      {role&&<><h2 className="text-2xl font-bold">{room.linked?(role==='host'?`${room.count+1} phones linked`:'Phone linked'):'Waiting for other phones'}</h2>
        {role==='host'&&room.count<3&&<div className="self-center rounded-3xl bg-white p-4"><QRCodeSVG size={220} value={`${location.origin}/?join=${code}`}/></div>}
        <p className="text-center text-4xl font-bold tracking-widest">{code}</p>
        {room.error&&<p className="text-amber-300">{room.error}</p>}
        <button className="btn go" disabled={!room.linked} onClick={()=>setScreen('source')}>Choose video</button>
        <button className="btn" onClick={room.reconnect}>Reconnect</button></>}
      <button className="btn" onClick={()=>{setRole(null);setSource(null);setScreen('welcome')}}>Leave</button></>}
    {screen==='source'&&<>
      <h2 className="text-2xl font-bold">{role==='host'?'Choose a video':'Match the Host’s video'}</h2>
      {role==='guest'&&<p>{source?source.kind==='file'?`Choose your copy of “${source.name}”.`:'The Host chose a YouTube video.':'Waiting for the Host to choose.'}</p>}
      {mismatch&&<p className="text-amber-300">This file differs from the Host’s. Pick the exact same copy.</p>}
      {['Gallery video','Movies and downloads','Other video file'].map((l,i)=><label key={l} className="btn flex items-center">{l}<input hidden type="file" accept={i<2?'video/*':'video/*,.mkv,.webm,.mov'} onChange={pick}/></label>)}
      {role==='host'&&<><input className="field" placeholder="Paste a YouTube link" value={link} onChange={e=>setLink(e.target.value)}/>
        <button className="btn go" disabled={!youtubeId(link)} onClick={()=>{setSource({kind:'yt',id:youtubeId(link)});setScreen('player')}}>Play YouTube on both</button></>}
      {source&&<button className="btn go" onClick={()=>setScreen('player')}>Open player</button>}
      <button className="btn" onClick={()=>setScreen('room')}>Device sync status</button></>}
    {screen==='help'&&<><h2 className="text-2xl font-bold">Settings and help</h2>
      <ul className="list-disc space-y-2 pl-5"><li>Put the Host on the left, both in landscape, edges touching.</li><li>Copy the same video to both phones with Quick Share.</li>
      <li>Use Zoom to fill the screens, then Size match and alignment to line up the seam.</li><li>The right phone starts muted to avoid echo.</li><li>YouTube plays in full on both phones, without splitting.</li></ul>
      <button className="btn" onClick={()=>setScreen('welcome')}>Back</button></>}
  </main>)
}
createRoot(document.getElementById('root')!).render(<App/>)
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js')
