import {useEffect,useRef,useState} from 'react'
import {fromVideo,youtube,Media} from './media'
import type {useRoom,Role} from './useRoom'
export type Source={kind:'file'|'yt';id?:string;name?:string;size?:number}
type Props={role:Role;room:ReturnType<typeof useRoom>;source:Source;url?:string;inbox:React.MutableRefObject<(m:any)=>void>;back:()=>void}
export default function Player({role,room,source,url,inbox,back}:Props){
  const media=useRef<Media>(),video=useRef<HTMLVideoElement>(null),box=useRef<HTMLDivElement>(null),remote=useRef<any>()
  const [zoom,setZoom]=useState(1),[x,setX]=useState(0),[y,setY]=useState(0),[fit,setFit]=useState(1)
  const [vol,setVol]=useState(role==='host'?1:0),[show,setShow]=useState(true),[blocked,setBlocked]=useState(false)
  const [lay,setLay]=useState(0),[pick,setPick]=useState(role==='host'?0:1)
  const [pos,setPos]=useState(0),[dur,setDur]=useState(0),[ready,setReady]=useState(0)
  const yt=source.kind==='yt',host=role==='host'
  const live=useRef({room,zoom,source,lay});live.current={room,zoom,source,lay}
  useEffect(()=>{
    const set=(m:Media)=>{media.current=m;setReady(n=>n+1)}
    if(yt)return youtube(box.current!,source.id!,set)
    if(video.current&&url)set(fromVideo(video.current,()=>setBlocked(true)))
  },[source.id,url])
  useEffect(()=>media.current?.volume(vol),[vol,ready])
  const broadcast=(force=false)=>{const m=media.current,{room,zoom,source,lay}=live.current
    room.send({t:'state',src:source,zoom,lay,force,time:m?.time()??0,playing:m?.playing()??false,at:Date.now()})}
  const follow=(s:any)=>{const m=media.current;if(!m)return
    setZoom(s.zoom);setLay(s.lay??0)
    const want=s.time+(s.playing?(live.current.room.hostNow()-s.at)/1000:0),diff=want-m.time()
    if(s.playing!==m.playing())s.playing?m.play():m.pause()
    if(s.force||Math.abs(diff)>(yt?0.6:s.playing?0.3:0.05))m.seek(want)
    m.rate(s.playing&&Math.abs(diff)>0.04&&Math.abs(diff)<=0.3?1+Math.sign(diff)*0.05:1)}
  const act=(a:string,v=0)=>{
    if(!host)return room.send({t:'cmd',a,v})
    const m=media.current;if(!m)return
    if(a==='toggle')m.playing()?m.pause():m.play()
    if(a==='seek')m.seek(Math.max(0,v))
    if(a==='skip')m.seek(Math.max(0,m.time()+v))
    if(a==='zoom'){setZoom(v);live.current.zoom=v}
    if(a==='layout'){setLay(v);live.current.lay=v}
    setTimeout(()=>broadcast(a!=='toggle'&&a!=='zoom'&&a!=='layout'),120)
  }
  inbox.current=m=>{if(host&&m.t==='cmd')act(m.a,m.v);if(!host&&m.t==='state'){remote.current=m;follow(m)}}
  useEffect(()=>{const i=setInterval(()=>{
    if(host)broadcast();else if(remote.current&&live.current.room.linked)follow(remote.current)
    setPos(media.current?.time()??0)},500);return()=>clearInterval(i)},[role,yt])
  useEffect(()=>{let lock:any;const get=()=>(navigator as any).wakeLock?.request('screen').then((l:any)=>lock=l).catch(()=>{})
    get();document.addEventListener('visibilitychange',get)
    return()=>{document.removeEventListener('visibilitychange',get);lock?.release()}},[])
  const full=async()=>{try{await document.documentElement.requestFullscreen();await (screen.orientation as any).lock(live.current.lay===3?'portrait':'landscape')}catch{}}
  const slider=(label:string,v:number,set:(n:number)=>void,min:number,max:number,step:number)=>(
    <label className="flex items-center gap-2 text-sm">{label}<input className="w-28 accent-violet-500" type="range" min={min} max={max} step={step} value={v} onChange={e=>set(+e.target.value)}/></label>)
  const [cols,rows]=[[2,1],[1,2],[2,2],[3,1]][lay],slot=pick%(cols*rows),col=slot%cols,row=Math.floor(slot/cols)
  return(<div className="fixed inset-0 flex flex-col bg-black">
    <div className="relative flex-1 overflow-hidden" onClick={()=>setShow(s=>!s)}>
      {yt?<div ref={box} className="h-full w-full"/>:
      <video ref={video} src={url} playsInline preload="auto" onLoadedMetadata={e=>setDur(e.currentTarget.duration)}
        className="absolute max-w-none object-contain" style={{width:`${cols*100}%`,height:`${rows*100}%`,left:`${-col*100}%`,top:`${-row*100}%`,transform:`translate(${x}px,${y}px) scale(${zoom*fit})`}}/>}
    </div>
    {blocked&&<button className="btn go absolute inset-x-8 top-1/3" onClick={()=>{media.current?.play();setBlocked(false)}}>Tap to allow playback</button>}
    {!url&&!yt&&<p className="absolute inset-x-0 top-1/3 text-center">Go back and choose the video file.</p>}
    {(show||yt)&&<div className={(yt?'':'absolute inset-x-0 bottom-0 ')+'max-h-[55%] overflow-auto bg-black/85 p-2 flex flex-wrap items-center justify-center gap-2'}>
      <button className="btn" onClick={back}>Back</button>
      <button className="btn" onClick={()=>act('skip',-10)}>−10s</button>
      <button className="btn go" onClick={()=>act('toggle')}>Play / Pause</button>
      <button className="btn" onClick={()=>act('skip',10)}>+10s</button>
      <button className="btn" onClick={()=>host?broadcast(true):remote.current&&follow({...remote.current,force:true})}>Sync</button>
      <button className="btn" onClick={full}>Fullscreen</button>
      <button className="btn" onClick={room.reconnect}>Reconnect</button>
      {!yt&&<button className="btn go" onClick={()=>act('layout',(lay+1)%4)}>Layout: {['Left-Right','Upar-Neeche','4 phones (2×2)','3 phones (khade)'][lay]}</button>}
      {!yt&&<button className="btn" onClick={()=>setPick((slot+1)%(cols*rows))}>Is phone ki jagah: {[rows>1?(row?'Neeche':'Upar'):'',cols>1?(col===0?'Left':col===cols-1?'Right':'Beech'):''].join(' ')}</button>}
      {!yt&&<input aria-label="Seek" className="w-full accent-violet-500" type="range" max={dur||0} value={pos} onChange={e=>act('seek',+e.target.value)}/>}
      {slider('Volume',vol,setVol,0,1,0.05)}
      {!yt&&<>{slider('Zoom / crop',zoom,v=>{setZoom(v);act('zoom',v)},1,2.5,0.05)}
        {slider('Size match',fit,setFit,0.8,1.2,0.01)}{slider('Left–right',x,setX,-150,150,1)}{slider('Up–down',y,setY,-150,150,1)}</>}
      <span className="text-xs text-violet-300">{room.linked?host?`${room.count+1} phones linked`:`Linked, ${room.rtt} ms`:'Reconnecting…'}</span>
    </div>}
  </div>)
}
