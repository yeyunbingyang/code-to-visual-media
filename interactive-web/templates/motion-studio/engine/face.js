(function(global){
const presets=[
 ['原画','base','base','base'],['微笑','base','base','smile'],['开怀','joy','joy','open','blush'],
 ['左眨眼','joy','base','smile'],['右眨眼','base','joy','smile'],['惊讶','base','base','round'],
 ['害羞','shut','shut','smile','blush'],['生气','mad','mad','frown'],['委屈','sad','sad','pout','blush'],
 ['流泪','sad','sad','frown','tear'],['困倦','shut','shut','round'],['星星眼','star','star','open'],
 ['爱心眼','heart','heart','smile','blush'],['螺旋眼','spiral','spiral','round'],['嘟嘴','base','base','pout','blush'],
 ['说话','base','base','closed','talk'],['安睡','shut','shut','closed'],['含泪笑','joy','joy','smile','tear']
];
function recipe(index,phase,options={}){
 let [,L,R,mouth,effect]=presets[index]||presets[0];
 let blink=!options.dynamic&&options.blink&&phase>=.733&&phase<.801;
 if(blink)for(const side of [0,1]){if(side?R==='base':L==='base'){if(side)R='shut';else L='shut'}}
 if(effect==='talk'||options.talk)mouth=['closed','open','round','closed','open','smile','open','closed','round','open','smile','closed'][Math.floor((phase%1)*12)];
 const hide=[],over=[];
 for(let [s,mode] of [['L',L],['R',R]]){
  if(['joy','shut','spiral'].includes(mode))hide.push('eye_'+s);
  if(mode!=='base')over.push([mode+'_'+s,'eye_'+s]);
 }
 if(mouth!=='base'){hide.push('mouth');over.push(['lip_'+mouth,'mouth'])}
 if(effect==='blush'||options.blush)over.push(['blush',null]);
 if(effect==='tear')for(let s of ['L','R'])over.push(['tear_'+s,'eye_'+s]);
 return {hide,over,modes:[L,R]}
}
const api={presets,recipe};if(typeof module==='object'&&module.exports)module.exports=api;else global.LayerFace=api
})(globalThis);
