'use strict'
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const read = path => fs.readFileSync('public/' + path, 'utf8')
const home = read('categories/数字信号处理DSP/index.html')
const links = [...home.matchAll(/class="dsp-read" href="([^"]+)/g)].map(m => decodeURIComponent(m[1]))
assert.equal(new Set(links).size, 32)
for (const url of links) {
  const html = read(url.slice(1).split('#')[0] + (url.endsWith('/') ? 'index.html' : ''))
  assert(!html.includes('katex-error'),url)
  if (url.startsWith('/dsp/')) {
    assert(html.includes('class="katex"') && html.includes('<details>'), url)
    assert(!html.includes('## '), url)
    assert(html.includes('data-options') && html.includes('data-chapter') && html.includes('MATLAB'),url)
  }
}
for (const name of ['index','audio','sonar','fft','filter','zplane','psd']) {
  const file = 'dsp-lab-parallel/'+name+'.html'
  const html = read(file)
  assert.equal((html.match(/<html/gi)||[]).length,1,file)
  assert(html === fs.readFileSync('source/'+file,'utf8'),file)
  for(const tag of html.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)) new vm.Script(tag[1])
}
const demos = [...home.matchAll(/data-demo="(\d+)"[\s\S]*?min="([^"]+)" max="([^"]+)" value="([^"]+)" step="([^"]+)"/g)]
assert.equal(demos.length,6)
for (const [,demo,min,max,value,step] of demos) {
  const elements = {input:{value,addEventListener(_,f){this.draw=f}},svg:{},output:{},div:{}}
  const box = {dataset:{demo},querySelector:key=>elements[key]}
  vm.runInNewContext(read('js/dsp.js'),{document:{querySelectorAll:()=>[box]}})
  assert.equal(box.hidden,false)
  for (let k=+min;k<=+max+1e-6;k+=+step) {
    elements.input.value=+k.toFixed(3)
    elements.input.draw()
    const caption=elements.div.textContent
    assert(!/NaN|undefined|Infinity/.test(elements.svg.innerHTML+caption))
    if(demo==='3' && k===24) assert(caption.includes('16、19、16'))
    if(demo==='3' && k===35) assert(caption.includes('没有折叠'))
    if(demo==='10' && k===3) assert(caption.includes('峰值为 7'))
    if(demo==='1' && k===5000) assert(caption.includes('3000 Hz'))
    if(demo==='9' && k===2) assert(caption.includes('= 3.5'))
  }
}
console.log('DSP checks passed: 32 links, 9 chapters, 6 sliders, 7 standalone pages')
const labIndex=read('dsp-lab-parallel/index.html')
const destinations=[...labIndex.matchAll(/class="card" href="([^"]+)"/g)]
assert.equal(destinations.length,14)
for (const [,url] of destinations) {
  const [path,anchor]=url.split('#')
  const file=read(path.slice(1)+(path.endsWith('/')?'index.html':''))
  if(anchor)assert(file.includes('id="'+anchor+'"'),url)
}
const script=read('dsp-lab-parallel/bench.js')
const api=new Proxy({},{get:()=>()=>({width:40})})
const nodes={}
for(const id of ['bw','gap','direction','spacing','pulse','pattern','resolution','lobes','bwLabel','gapLabel','directionLabel','spacingLabel']){
  nodes[id]={clientWidth:320,getContext:()=>api,value:({bw:3000,gap:32,direction:30,spacing:.5})[id]}
}
const env={document:{getElementById:id=>nodes[id],querySelectorAll:()=>[]},addEventListener:()=>{}}
vm.runInNewContext(script,env)
assert(nodes.resolution.textContent.includes('0.250 m'))
assert(nodes.resolution.textContent.includes('0.500 m'))
nodes.spacing.value=1
env.sonar()
assert(nodes.lobes.textContent.includes('-30.0°'))
const tone=Array.from({length:1024},(_,i)=>Math.cos(2*Math.PI*64*i/1024))
const spectrum=env.fft(tone,0,1024)
assert.equal(spectrum.indexOf(Math.max(...spectrum)),64)
assert(Math.abs(spectrum[64])<1e-6)
const signal=Array.from({length:1024},(_,i)=>Math.sin(i*.17)+Math.cos(i*.3))
const spectrum2=env.fft(signal,0,1024)
for(const k of [0,2,28,49,512]){
  let re=0,im=0
  signal.forEach((x,i)=>{
    const v=x*(.5-.5*Math.cos(2*Math.PI*i/1024))
    re+=v*Math.cos(2*Math.PI*i*k/1024)
    im-=v*Math.sin(2*Math.PI*i*k/1024)
  })
  const db=20*Math.log10(Math.max(1e-6,Math.hypot(re,im)*(k&&k!==512?4:2)/1024))
  assert(Math.abs(spectrum2[k]-db)<1e-5)
}
console.log('14 experiment links, FFT vs DFT, array and pulse calculations passed')
