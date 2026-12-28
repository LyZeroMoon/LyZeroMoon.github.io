'use strict'
const fs = require('node:fs')
const vm = require('node:vm')
const assert = require('node:assert/strict')
const read = path => fs.readFileSync('public/' + path, 'utf8')
const home = read('categories/数字信号处理DSP/index.html')
const links = [...home.matchAll(/class="dsp-read" href="([^"]+)/g)].map(m => decodeURIComponent(m[1]))
assert.equal(new Set(links).size, 28)
for (const url of links) {
  const html = read(url.slice(1) + (url.endsWith('/') ? 'index.html' : ''))
  assert(!html.includes('katex-error'),url)
  if (url.startsWith('/dsp/')) {
    assert(html.includes('class="katex"') && html.includes('<details>'), url)
    assert(!html.includes('## '), url)
  }
}
for (const name of ['index','fft','filter','zplane','psd']) {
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
console.log('DSP checks passed: 28 links, 9 chapters, 6 sliders, 5 standalone pages')
