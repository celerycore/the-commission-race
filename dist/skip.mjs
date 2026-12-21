export function confirmSkip(onSkip){
 if(document.getElementById('tutorial-exit'))return
 const d=document.createElement('dialog')
 d.id='tutorial-exit'
 d.setAttribute('aria-labelledby','skip-title')
 d.style.cssText='width:min(90vw,380px);padding:20px;background:#13262e;color:#fff1d3;border:2px solid #dab777;border-radius:16px;box-shadow:0 10px 80px #000a'
 d.innerHTML='<h2 id="skip-title" style="color:#ffd797;margin:0 0 12px">Skip tutorial?</h2><p>You can go back to this tutorial later. Are you sure you want to skip?</p><div style="display:flex;gap:12px;margin-top:18px"><button type="button" autofocus>Cancel</button><button type="button" class="primary">Skip to lobby</button></div>'
 const [cancel,skip]=d.querySelectorAll('button')
 for(const b of [cancel,skip])b.style.cssText='flex:1;min-height:46px;padding:8px;border-radius:8px;border:1px solid #ddbd7f;background:'+(b===cancel?'#273945;color:white':'#f6d192;color:#241926')
 const finish=yes=>{if(!d.open)return;d.close();d.remove();if(yes)onSkip()}
 cancel.onclick=()=>finish(false)
 skip.onclick=()=>finish(true)
 d.oncancel=e=>{e.preventDefault();finish(false)}
 document.body.append(d);d.showModal()
}
