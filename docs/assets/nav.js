for(const el of document.querySelectorAll('[data-close]'))el.onclick=()=>el.closest('dialog').close()
document.getElementById('how').onclick=()=>document.getElementById('about').showModal()
for(const el of document.querySelectorAll('dialog'))el.addEventListener('click',e=>{
 if(e.target!==el)return
 let b=el.getBoundingClientRect()
 if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)el.close()
})

for(const b of document.querySelectorAll('[data-info]'))b.onclick=()=>document.getElementById('about').showModal()
