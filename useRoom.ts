import {useEffect,useRef,useState} from 'react'
import Peer,{DataConnection} from 'peerjs'
export type Role='host'|'guest'
export function useRoom(role:Role|null,code:string,onMsg:(m:any)=>void){
  const [count,setCount]=useState(0),linked=count>0,[error,setError]=useState(''),[rtt,setRtt]=useState(0),[attempt,setAttempt]=useState(0)
  const conns=useRef(new Set<DataConnection>()),offset=useRef(0),best=useRef(1e9),handler=useRef(onMsg)
  handler.current=onMsg
  useEffect(()=>{
    if(!role)return
    let dead=false,timer=0,ping=0
    const peer=role==='host'?new Peer('dualtab-'+code):new Peer()
    const retry=()=>{clearTimeout(timer);if(!dead)timer=window.setTimeout(()=>setAttempt(a=>a+1),2500)}
    const wire=(c:DataConnection)=>{
      c.on('open',()=>{
        conns.current.add(c);best.current=1e9;setCount(conns.current.size);setError('')
        if(role==='guest')ping=window.setInterval(()=>c.send({t:'ping',c:Date.now()}),1000)
      })
      c.on('data',(m:any)=>{
        if(m.t==='ping')c.send({t:'pong',c:m.c,h:Date.now()})
        else if(m.t==='pong'){
          const now=Date.now(),r=now-m.c;setRtt(r);best.current+=1
          if(r<best.current){best.current=r;offset.current=m.h-(m.c+now)/2}
        } else handler.current(m)
      })
      c.on('close',()=>{if(!conns.current.delete(c))return;setCount(conns.current.size);clearInterval(ping);if(role==='guest')retry()})
    }
    peer.on('open',()=>{if(role==='guest')wire(peer.connect('dualtab-'+code,{reliable:true}))})
    peer.on('connection',wire)
    peer.on('disconnected',()=>{if(!dead&&!peer.destroyed)peer.reconnect()})
    peer.on('error',e=>{setError(e.type==='peer-unavailable'?'Room not found. Check the code and keep the Host open.':'Connection problem: '+e.type);retry()})
    return()=>{dead=true;clearTimeout(timer);clearInterval(ping);conns.current.clear();setCount(0);peer.destroy()}
  },[role,code,attempt])
  return{linked,count,error,rtt,
    send:(m:object)=>conns.current.forEach(c=>{if(c.open)c.send(m)}),
    hostNow:()=>Date.now()+(role==='guest'?offset.current:0),
    reconnect:()=>setAttempt(a=>a+1)}
}
