'use strict'
const $=id=>document.getElementById(id)
const tau=Math.PI*2
const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i))
function graph(id,y,first,last,title,min=0,max=1){
  const c=$(id),w=c.width=Math.max(520,2*c.clientWidth),h=c.height=430,g=c.getContext('2d')
  const pos=v=>358-290*(v-min)/(max-min)
  g.font='25px sans-serif'
  g.fillStyle='#d9f0fb'
  g.fillText(title,24,39)
  g.fillText(first,24,406)
  g.fillText(last,w-g.measureText(last).width-24,406)
  g.strokeStyle='#355064'
  for(let i=0;i<5;i++)g.fillRect(24,67+72.5*i,w-48,1)
  g.strokeStyle='#62e1d3';g.lineWidth=3;g.beginPath()
  y.forEach((v,i)=>g.lineTo(24+(w-48)*i/(y.length-1),pos(Math.min(max,Math.max(min,v)))))
  g.stroke()
}
function sonar(){
  const B=+$('bw').value,d=+$('gap').value,N=192,fs=48000
  const phase=k=>Math.PI*B*(k-N/2)**2/(N*fs)
  const amp=seq(289,j=>{
    let re=0,im=0
    for(const delay of [0,d])for(let i=0;i<N;i++){
      const k=i+j-96-delay
      if(k<0||k>=N)continue
      const a=phase(k)-phase(i)
      re+=Math.cos(a);im+=Math.sin(a)
    }
    return Math.hypot(re,im)
  })
  $('bwLabel').textContent=B+' Hz'
  $('gapLabel').textContent=d+' 点'
  graph('pulse',amp,'−1.5 m','3 m','匹配滤波幅度 / 相对距离',0,Math.max(...amp))
  $('resolution').textContent='两目标相距 '+(750*d/fs).toFixed(3)+' m。按 c/(2B) 估计，距离分辨率约 '+(750/B).toFixed(3)+' m。图形按峰值归一化，旁瓣和相位也会影响分辨。'
  const angle=+$('direction').value,spacing=+$('spacing').value,u=Math.sin(angle*tau/360)
  const pattern=seq(721,i=>{
    const a=tau*spacing*(Math.sin((i/4-90)*tau/360)-u)
    let re=0,im=0
    for(let m=0;m<8;m++){re+=Math.cos(a*m);im+=Math.sin(a*m)}
    return Math.hypot(re,im)/8
  })
  graph('pattern',pattern,'−90°','90°','归一化幅度 / 扫描角')
  $('directionLabel').textContent=angle+'°'
  $('spacingLabel').textContent=spacing+' λ'
  const others=[-2,-1,1,2].map(k=>u+k/spacing).filter(v=>Math.abs(v)<=1).map(v=>(Math.asin(v)*360/tau).toFixed(1)+'°')
  $('lobes').textContent=others.length?'同样高的栅瓣出现在 '+others.join('、')+'。仅凭最大峰无法确定来向。':'当前方向没有等高栅瓣。增大阵元间距，比较主瓣宽度和新出现的峰。'
}
function fft(signal,start,n){
  const x=new Float64Array(n),y=new Float64Array(n)
  for(let i=0,j=0;i<n;i++){
    x[j]=(signal[start+i]||0)*(.5-.5*Math.cos(tau*i/n))
    let bit=n>>1
    while(j&bit){j^=bit;bit>>=1}
    j^=bit
  }
  for(let len=2;len<=n;len*=2)for(let k=0;k<len/2;k++){
    const c=Math.cos(tau*k/len),s=Math.sin(tau*k/len)
    for(let a=k;a<n;a+=len){
      const b=a+len/2,re=c*x[b]+s*y[b],im=c*y[b]-s*x[b]
      x[b]=x[a]-re;y[b]=y[a]-im;x[a]+=re;y[a]+=im
    }
  }
  return seq(n/2+1,k=>20*Math.log10(Math.max(1e-6,Math.hypot(x[k],y[k])*(k&&k<n/2?4:2)/n)))
}
function audioLab(){
  let rate=16000,samples=Float32Array.from(seq(rate*3,i=>.35*Math.sin(tau*440*i/rate)+.14*Math.sin(tau*3000*i/rate)))
  let ctx,source,filter,version=0
  function frame(){
    const offset=Math.round(+$('offset').value*rate)
    $('time').textContent=(offset/rate).toFixed(3)+' s'
    graph('wave',seq(1024,i=>samples[offset+i]||0),'0','1023 点','波形 / 样本下标',-1,1)
    const spec=fft(samples,offset,1024),k=spec.indexOf(Math.max(...spec))
    graph('spectrum',spec,'0 Hz',rate/2+' Hz','单边幅度 / −100 至 0 dBFS',-100,0)
    $('peak').textContent='Hann 窗 1024 点，频点间隔 '+(rate/1024).toFixed(2)+' Hz。'+(spec[k]<=-120?'当前窗口静音。':'最大谱线所在频点 '+(k*rate/1024).toFixed(1)+' Hz。')
  }
  function draw(){
    $('offset').max=Math.max(0,(samples.length-1024)/rate)
    $('cut').max=Math.floor(rate*.49)
    $('info').textContent='分析采样率 '+rate+' Hz · 长度 '+(samples.length/rate).toFixed(2)+' s。解码时可能按设备采样率重采样。'
    frame()
    const c=$('map'),g=c.getContext('2d')
    c.width=320;c.height=257
    for(let j=0;j<320;j++){
      const spec=fft(samples,Math.round(j*Math.max(0,samples.length-512)/319),512)
      spec.forEach((v,k)=>{
        const t=Math.max(0,Math.min(1,(v+90)/90))
        g.fillStyle='hsl('+(220-180*t)+',85%,'+(10+t*65)+'%)';g.fillRect(j,256-k,1,1)
      })
    }
    $('scale').textContent='从左到右为记录时间，从下到上为 0 至 '+rate/2+' Hz。512 点 Hann 窗，深蓝到亮黄表示 −90 至 0 dBFS。'
  }
  function stop(){
    if(source){source.onended=null;source.stop();source=null}
    filter=null;$('playing').textContent='已停止'
  }
  async function context(){
    ctx ||= new AudioContext()
    await ctx.resume()
  }
  $('wav').onchange=async e=>{
    const file=e.target.files[0]
    if(!file)return
    stop()
    const current=++version
    if(file.size>32*1024*1024){$('info').textContent='请选择小于 32 MB 的 WAV，当前信号未变。';return}
    try{
      await context()
      const decoded=await ctx.decodeAudioData(await file.arrayBuffer())
      if(current!==version)return
      rate=decoded.sampleRate;samples=decoded.getChannelData(0).slice(0,10*rate)
      $('offset').value=0;draw();cut()
    }catch{$('info').textContent='无法读取该录音，请尝试 PCM WAV。当前信号未变。'}
  }
  async function play(low){
    try{
      await context();stop()
      const buffer=ctx.createBuffer(1,samples.length,rate)
      buffer.copyToChannel(samples,0)
      source=ctx.createBufferSource();source.buffer=buffer
      const gain=ctx.createGain();gain.gain.value=.22;gain.connect(ctx.destination)
      if(low){
        filter=ctx.createBiquadFilter();filter.type='lowpass';filter.Q.value=-3.0103
        filter.frequency.value=+$('cut').value;source.connect(filter);filter.connect(gain)
      }else source.connect(gain)
      source.onended=()=>{source=null;filter=null;$('playing').textContent='播放结束'}
      source.start();$('playing').textContent=low?'正在播放低通输出':'正在播放原声'
    }catch{$('playing').textContent='浏览器无法开始播放。'}
  }
  function cut(){
    $('cutLabel').textContent=$('cut').value+' Hz'
    if(filter)filter.frequency.setTargetAtTime(+$('cut').value,ctx.currentTime,.015)
  }
  $('original').onclick=()=>play(false);$('filtered').onclick=()=>play(true);$('stop').onclick=stop
  $('cut').oninput=cut;$('offset').oninput=frame
  draw();cut()
  addEventListener('resize',frame)
}
if($('wave'))audioLab()
else{
  document.querySelectorAll('input').forEach(el=>el.oninput=sonar)
  addEventListener('resize',sonar);sonar()
}
