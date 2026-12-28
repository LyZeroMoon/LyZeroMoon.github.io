(() => {
  const seq = (n, fn) => Array.from({length:n}, (_,i)=>fn(i))
  const orange = '#df7629'
  const curve = (values, color='currentColor', dashed=false) =>
    '<polyline fill="none" stroke="'+color+'" stroke-width="3" stroke-dasharray="'+(dashed?'7 5':'none')+'" points="'+
    values.map((y,i)=>(10+600*i/(values.length-1))+','+y).join(' ')+'"/>'
  const axis = y => '<path d="M10 '+y+'h600" stroke="currentColor" opacity=".4"/>'
  function sample(f) {
    const alias = Math.min(f,8000-f)
    const wave = (hz,t)=>90-68*Math.cos(2*Math.PI*hz*t/8000)
    const plot = hz => seq(481,i=>wave(hz,i/40))
    return [axis(90)+curve(plot(f))+curve(plot(alias),orange,true)+
      seq(13,i=>'<circle cx="'+(10+50*i)+'" cy="'+wave(f,i)+'" r="5" fill="currentColor"/>').join(''),
      '采样率 8 kHz。实线为 '+f+' Hz 余弦，橙色虚线为 '+alias+' Hz 余弦。圆点是 13 个采样值。'+
      (f>4000?'两条曲线在每个采样点都重合。':'两条曲线完全重合。试着调到 4 kHz 以上。')]
  }
  function fold(n) {
    const x=[1,2,1,0,2,1,3,1,0,2,1,1]
    const y=[1,0,2,1,3,1,0,2,1,2,0,1,3,1,2,0,1,2,1,3,0,1,2,1]
    const linear=seq(x.length+y.length-1,k=>x.reduce((sum,v,i)=>sum+v*(y[k-i]||0),0))
    const bar = (i,base,height,color)=>'<rect x="'+(10+15*i)+'" y="'+(162-5*(base+height))+'" width="11" height="'+5*height+'" fill="'+color+'"/>'
    const bars = seq(n,i=>bar(i,0,linear[i]||0,'currentColor')+bar(i,linear[i]||0,linear[i+n]||0,orange))
    return [axis(162)+bars.join(''),'复习课件第 36 页的 12 点与 24 点序列。横轴从 0 到 '+(n-1)+'。'+
      (n<35?'橙色为折回的 '+(35-n)+' 项。第 0 点由 1 变为 1 + '+linear[n]+' = '+(1+linear[n])+'。前三点为 '+[0,1,2].map(i=>linear[i]+(linear[i+n]||0)).join('、')+'。试试 N = 35。':
      '没有折叠，峰值为 28。'+(n>35?'末尾多出 '+(n-35)+' 个零。':''))]
  }
  function lms(mu) {
    let w=0
    const weights=seq(31,()=>{const prev=w; w+=mu*(0.8-w); return prev})
    return [axis(170)+curve([90,90],orange,true)+curve(weights.map(v=>170-100*v)),
      '取 x = 1、d = 0.8、初值为 0。橙色虚线是目标权重 0.8。30 次更新后 w = '+weights[30].toFixed(4)+'。'+
      (mu===0?'步长为零，权重保持不变。':mu===2?'权重在 0 和 1.6 之间来回跳动。':mu>1?'误差交替变号，逐渐衰减。':mu===1?'一步到达目标。':'权重从下方逐步靠近目标。')]
  }
  function convolve(n) {
    const x=[1,2,3], h=[1,0,.5]
    const terms=x.map((v,k)=>v*(h[n-k]||0))
    const bars=terms.map((v,i)=>'<rect x="'+(65+200*i)+'" y="'+(145-v*42)+'" width="90" height="'+(v*42)+'" fill="currentColor"/><text x="'+(110+200*i)+'" y="172" text-anchor="middle" font-size="22" fill="currentColor">'+v+'</text>')
    return [axis(145)+bars.join(""),"输入 [1, 2, 3]，回声响应 [1, 0, 0.5]。每根柱表示 x[k] × h[n−k]。此时 y["+n+"] = "+terms.join(" + ")+" = "+terms.reduce((a,b)=>a+b)]
  }
  function correlate(m) {
    const pulse=i=>[1,2,-1,1][i]||0
    const line=d=>seq(21,i=>90-34*pulse(i-6-d))
    const r=seq(21,i=>pulse(i-9)*pulse(i-6-m)).reduce((a,b)=>a+b)
    return [axis(90)+curve(line(3))+curve(line(m),orange,true),"实线为晚到 3 点的接收信号，虚线为移动后的参考信号。对应点相乘再求和，相关值为 "+r+"。"+(m===3?"峰值为 7，48 kHz 下对应 62.5 微秒。":"试着让两条线重合。")]
  }
  function synthesize(n) {
    const points=seq(601,i=>{const t=i*Math.PI/150;return 90-70*4/Math.PI*seq(n,k=>Math.sin((2*k+1)*t)/(2*k+1)).reduce((a,b)=>a+b)})
    return [axis(90)+curve(points),"从基频叠加到第 "+(2*n-1)+" 次奇谐波，振幅按谐波次数的倒数衰减。观察方波跳变处，增加项数会缩窄振铃区域，但过冲不会消失。"]
  }
  document.querySelectorAll('.dsp-demo').forEach(box=>{
    const input=box.querySelector('input')
    const model={1:sample,3:fold,8:lms,9:convolve,10:correlate,11:synthesize}[box.dataset.demo]
    function draw() {
      const [graphic,caption]=model(Number(input.value))
      box.querySelector('output').textContent=input.value
      box.querySelector('svg').innerHTML=graphic
      box.querySelector('div').textContent=caption
    }
    input.addEventListener('input',draw)
    draw()
    box.hidden=false
  })
})()
