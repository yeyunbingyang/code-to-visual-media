import {Muxer,ArrayBufferTarget} from 'mp4-muxer'
export function download(blob,name){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=name;a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
export async function encode(canvas,fps,frames,draw){
 const {width,height}=canvas
 const config={codec:height>1080?'avc1.640034':'avc1.64002a',width,height,bitrate:height*12000,framerate:fps}
 if(!window.VideoEncoder||!(await VideoEncoder.isConfigSupported(config)).supported)throw Error('当前 Chrome 不支持此编码尺寸，请降低分辨率或帧率')
 const target=new ArrayBufferTarget()
 const mux=new Muxer({target,video:{codec:'avc',width,height},fastStart:'in-memory'})
 let failure
 const encoder=new VideoEncoder({output:(chunk,meta)=>mux.addVideoChunk(chunk,meta),error:e=>failure=e})
 try{
 encoder.configure(config)
 for(let i=0;i<frames;i++){
 if(failure)throw failure
 await draw(i)
 const frame=new VideoFrame(canvas,{timestamp:Math.round(i*1e6/fps),duration:Math.round(1e6/fps)})
 try{encoder.encode(frame,{keyFrame:i%(fps*2)===0})}finally{frame.close()}
 if(encoder.encodeQueueSize>4)await encoder.flush()
 }
 await encoder.flush()
 mux.finalize()
 download(new Blob([target.buffer],{type:'video/mp4'}),'映场.mp4')
 }finally{if(encoder.state!=='closed')encoder.close()}
}
