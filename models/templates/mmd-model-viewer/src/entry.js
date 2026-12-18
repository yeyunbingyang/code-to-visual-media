if(new URLSearchParams(location.search).has('classic')){
 document.querySelector('#appShell').hidden=false
 await import('./main.js')
}else{
 document.querySelector('#appShell').remove()
 await import('./studio/studio.js')
}
