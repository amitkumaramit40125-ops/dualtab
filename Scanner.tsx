import {useEffect,useRef,useState} from 'react'
export default function Scanner({found}:{found:(s:string)=>void}){
  const v=useRef<HTMLVideoElement>(null),[msg,setMsg]=useState('Point at the Host’s QR code.')
  useEffect(()=>{let stream:MediaStream|undefined,timer=0,dead=false
    const D=(window as any).BarcodeDetector
    if(!D){setMsg('Scanning isn’t supported here. Use your camera app or type the code.');return}
    navigator.mediaDevices.getUserMedia({video:{facingMode:'environment'}}).then(async s=>{
      if(dead)return s.getTracks().forEach(t=>t.stop())
      stream=s;v.current!.srcObject=s;await v.current!.play()
      const d=new D({formats:['qr_code']})
      timer=window.setInterval(async()=>{const r=await d.detect(v.current).catch(()=>[]);if(r[0])found(r[0].rawValue)},400)
    }).catch(()=>setMsg('Camera blocked. Allow it in Chrome or type the code.'))
    return()=>{dead=true;clearInterval(timer);stream?.getTracks().forEach(t=>t.stop())}},[])
  return <div><video ref={v} muted playsInline className="w-full rounded-2xl"/><p>{msg}</p></div>
}
