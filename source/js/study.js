(() => {
  const key='lyz-dsp-v1'
  const find=s=>document.querySelector(s)
  const chapter=find('[data-chapter]')?.dataset.chapter
  const units=Array.from(document.querySelectorAll('[data-unit]'))
  let state={}
  function load(){
    try {state=JSON.parse(localStorage.getItem(key))||{}} catch {}
  }
  function save(){
    try {localStorage.setItem(key,JSON.stringify(state))} catch {}
    show()
  }
  function show(){
    const list=Array.from({length:9},(_,i)=>state[i+1]||{})
    find('[data-progress]').textContent='已学 '+list.filter(x=>x.done).length+'/9 · 错题 '+list.filter(x=>x.wrong).length
    if(chapter){
      find('[data-done]').textContent=state[chapter]?.done?'已学 ✓ · 撤销':'标记已学'
      return
    }
    const resume=find('[data-resume]')
    if(state.last && /^[1-9]$/.test(state.last)){
      resume.hidden=false
      resume.href='/dsp/'+state.last+'/'
      resume.textContent='继续第 '+state.last+' 章 →'
    }
    units.forEach((el,i)=>{
      const tag=el.querySelector('[data-mark]')
      tag.textContent=list[i].done?'已学 ✓ ':''
      if(list[i].wrong){
        const a=document.createElement('a')
        a.href='/dsp/'+(i+1)+'/#review'
        a.textContent='复习错题'
        tag.append(a)
      }
    })
  }
  load()
  if(chapter){
    state.last=chapter
    save()
    const options=find('[data-options]')
    options.id='review'
    for(const button of options.querySelectorAll('button')){
      button.onclick=()=>{
        const right=button.dataset.choice===options.dataset.answer
        find('[data-result]').textContent=right?'回答正确。':'再试一次，或展开下方解析。'
        find('[data-explanation]').open=right
        load()
        state[chapter]={...state[chapter],wrong:!right}
        save()
      }
    }
    find('[data-done]').onclick=()=>{
      load()
      state[chapter]={...state[chapter],done:!state[chapter]?.done}
      save()
    }
    find('[data-print]').onclick=()=>window.print()
    let closed=[]
    addEventListener('beforeprint',()=>{closed=[...document.querySelectorAll('article details:not([open])')]; closed.forEach(x=>x.open=true)})
    addEventListener('afterprint',()=>closed.forEach(x=>x.open=false))
  } else {
    const input=find('[data-find]')
    input.oninput=()=>{
      const norm=s=>s.toLowerCase().replace(/\s/g,'')
      const q=norm(input.value)
      units.forEach(el=>el.hidden=!norm(el.textContent).includes(q))
      find('[data-count]').textContent=q?'匹配 '+units.filter(x=>!x.hidden).length+' 章，清空搜索可查看全部。':''
    }
    document.querySelectorAll('.dsp-course nav a').forEach(a=>a.onclick=()=>{input.value='';input.oninput()})
    show()
  }
  addEventListener('pageshow',()=>{load();show()})
  addEventListener('storage',()=>{load();show()})
})()
