export interface Media{time():number;playing():boolean;play():void;pause():void;seek(t:number):void;rate(r:number):void;volume(v:number):void}
export const fromVideo=(v:HTMLVideoElement,blocked:()=>void):Media=>({
  time:()=>v.currentTime,playing:()=>!v.paused,
  play:()=>{v.play().catch(blocked)},pause:()=>v.pause(),
  seek:t=>{v.currentTime=t},rate:r=>{v.playbackRate=r},volume:x=>{v.volume=x;v.muted=x===0}})
export function youtube(el:HTMLElement,id:string,ready:(m:Media)=>void){
  const w=window as any
  let player:any,dead=false
  const make=()=>{if(dead)return;const slot=document.createElement('div');el.replaceChildren(slot)
    player=new w.YT.Player(slot,{videoId:id,width:'100%',height:'100%',playerVars:{playsinline:1},events:{onReady:()=>ready({
      time:()=>player.getCurrentTime(),playing:()=>[1,3].includes(player.getPlayerState()),
      play:()=>player.playVideo(),pause:()=>player.pauseVideo(),seek:t=>player.seekTo(t,true),rate:()=>{},
      volume:x=>{x?player.unMute():player.mute();player.setVolume(x*100)}})}})}
  if(w.YT?.Player)make()
  else{w.onYouTubeIframeAPIReady=make;const s=document.createElement('script');s.src='https://www.youtube.com/iframe_api';document.head.append(s)}
  return()=>{dead=true;player?.destroy()}
}
export const youtubeId=(s:string)=>s.match(/(?:v=|youtu\.be\/|shorts\/|embed\/|live\/)([\w-]{11})/)?.[1]
