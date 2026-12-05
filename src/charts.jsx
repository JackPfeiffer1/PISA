import React, {useId} from 'react';
import {systems, core, outliers, q1, q3, medGDP, fence, average, median, sd, regression} from './stats';

import {useReveal} from './useReveal';

const config = {
  logGDP: {range:[Math.log(5000),Math.log(160000)], ticks:[5000,10000,20000,40000,80000,160000].map(Math.log), label:'GDP per person (Int$, log scale)', money:true},
  screen: {range:[0,4], ticks:[0,1,2,3,4], label:'Leisure screen time (hours per school day)'},
  gdp: {range:[0,150000], ticks:[0,50000,100000,150000], label:'GDP per person (international $)', money:true},
  spending: {range:[0,7500],ticks:[0,2500,5000,7500], label:'Education spending per person (international $)',money:true},
  math: {range:[300,600],ticks:[300,400,500,600],label:'Math score (PISA points)'},
  dx: {range:[-2,2],ticks:[-2,-1,0,1,2],label:'Screen time above or below prediction (hours)'},
  dy: {range:[-120,120],ticks:[-100,-50,0,50,100],label:'Math score above or below prediction (points)'}
};
const scale = ([a,b], [c,d]) => v => c+(v-a)*(d-c)/(b-a);
const xs=[78,776], ys=[450,65];
const fmt = (n, money) => money && n ? (n/1000)+'k' : String(n).replace('-','−');
export function Scatter({x='screen', y='math', fit='line', focus, trim=false, showOutliers=false, residual=false, label, showDistances=false}) {
  const clip=useId();
  const cx=config[x], cy=config[y], X=scale(cx.range,xs), Y=scale(cy.range,ys);
  const rows=trim ? core : systems;
  const inputs=rows.map(d=>d[x]), outputs=rows.map(d=>d[y]);
  const model=regression(fit==='log'?inputs.map(Math.log):inputs,outputs);
  const low=Math.min(...inputs), hi=Math.max(...inputs);
  const path=Array.from({length:65},(_,i)=>{
    const v=low+(hi-low)*i/64;
    return (i?'L':'M')+X(v).toFixed(2)+' '+Y(model.predict(fit==='log'?Math.log(v):v)).toFixed(2);
  }).join(' ');
  const straight = regression(inputs, outputs);
  const straightPath='M'+X(low)+' '+Y(straight.predict(low))+' L'+X(hi)+' '+Y(straight.predict(hi));
  const d=systems.find(d=>d.code===focus);
  const px=d && X(d[x]), py=d && Y(d[y]);
  return <svg className="scatter" viewBox="0 0 820 550" role="img" aria-label={label||cy.label+' by '+cx.label}>
    <defs><clipPath id={clip}><rect x="68" y="52" width="719" height="409"/></clipPath></defs>
    <text x="77" y="33" className="axis-name">{cy.label}</text>
    {cy.ticks.map(t=><g key={t}><line className={t===0?'zero':'gridline'} x1={xs[0]} x2={xs[1]} y1={Y(t)} y2={Y(t)}/><text className="tick" x="61" y={Y(t)+7} textAnchor="end">{fmt(t)}</text></g>)}
    {cx.ticks.map(t=><g key={t}><line className="gridline" x1={X(t)} x2={X(t)} y1={ys[0]} y2={ys[0]+8}/><text className="tick" x={X(t)} y="488" textAnchor="middle">{fmt(x==='logGDP'?Math.round(Math.exp(t)):t,cx.money)}</text></g>)}
    {x==='dx'&&<line className="zero" x1={X(0)} x2={X(0)} y1={ys[0]} y2={ys[1]}/>}
    <text className="axis-name" x="426" y="535" textAnchor="middle">{cx.label}</text>
    <g clipPath={'url(#'+clip+')'}>
      {fit==='log' && !focus && y==='math' && <path className="prior-fit" d={straightPath}/>}
      {showDistances && <g className="fit-distances">{systems.map(row=><line key={row.code} x1={X(row[x])} x2={X(row[x])} y1={Y(row[y])} y2={Y(model.predict(row[x]))}/>)}</g>}
      {fit&&<path className="fitline" d={path}/>}
      {systems.map(row=>{
        const out=row.gdp>fence, chosen=row.code===focus;
        return <circle key={row.code} className={'dot '+(chosen||showOutliers&&out?'highlight':'')} cx={X(row[x])} cy={Y(row[y])} r={chosen?8:5.8} opacity={trim&&out?0: focus&&!chosen?.39:.9}><title>{row.name}</title></circle>;
      })}
      {d&&residual&&<line className="deviation" x1={px} x2={px} y1={py} y2={Y(model.predict(fit==='log'?Math.log(d[x]):d[x]))}/>}
    </g>
    {fit==='log'&&!focus&&y==='math'&&<text x={X(124000)} y={Y(straight.predict(124000))-16} className="fit-caption" textAnchor="middle">Straight line</text>}
    {d&&<g className="annotation" key={focus+x+y}>
      <circle cx={px} cy={py} r="12" fill="none" stroke="var(--accent)" strokeWidth="2"/>
      <text x={px+(px>640?-13:13)} y={py-19} textAnchor={px>640?'end':'start'}>{d.name}</text>
    </g>}
  </svg>;
}

const bins=Array.from({length:11},(_,i)=>systems.filter(d=>d.math>=325+i*25&&d.math<350+i*25).sort((a,b)=>a.math-b.math));
const histX=scale([325,600],[65,769]), base=439, rowHeight=23;
export function Distribution({marker, band=0, normal=false}) {
  const X=histX;
  const reference=Array.from({length:101},(_,i)=>{
    const v=325+275*i/100, y=base-systems.length*25/(sd*Math.sqrt(2*Math.PI))*Math.exp(-.5*((v-average)/sd)**2)*rowHeight;
    return (i?'L':'M')+X(v).toFixed(1)+' '+y.toFixed(1);
  }).join(' ');
  const lo=Math.max(325,average-band*sd), hi=Math.min(600,average+band*sd);
  return <svg viewBox="0 0 830 547" role="img" aria-label="Distribution of math scores, one mark per education system, grouped into 25-point bins">
    <text x="65" y="35" className="axis-name">One dot per education system</text>
    {band>0&&<rect className="band" x={X(lo)} width={X(hi)-X(lo)} y="60" height={base-60}/>}
    {bins.map((bin,i)=>bin.map((row,j)=><circle key={row.code} style={{'--from-x':(X(row.math)-X(337.5+i*25))+'px','--from-y':((j+.5)*rowHeight-10)+'px','--delay':(i*10+j*12)+'ms'}} className={'hist-dot '+(!normal?'assemble ':'')+(band&&Math.abs(row.math-average)>band*sd?'muted':'')} cx={X(337.5+i*25)} cy={base-(j+.5)*rowHeight} r="9.5"><title>{row.name}</title></circle>))}
    {normal&&<path className="normal draw" d={reference} />}
    <line className="rule" x1="65" x2="769" y1={base+1} y2={base+1}/>
    {[350,400,450,500,550,600].map(n=><text className="tick" key={n} x={X(n)} y="477" textAnchor="middle">{n}</text>)}
    {marker&&<g key={marker} className="appear"><line className="deviation" x1={X(marker==='Mean'?average:median)} x2={X(marker==='Mean'?average:median)} y1="104" y2={base}/><text className="plot-label" x={X(marker==='Mean'?average:median)} y="89" textAnchor="middle">{marker}</text></g>}
    <text className="axis-name" x="417" y="525" textAnchor="middle">Math score (PISA points)</text>
  </svg>;
}

export function BoxPlot({step}) {
  const X=scale([0,150000],[74,1204]), y=210;
  const t=useReveal(step>0, 900);
  const maximum=Math.max(...systems.map(d=>d.gdp)), lastInlier=Math.max(...core.map(d=>d.gdp));
  const whiskers=[Math.min(...core.map(d=>d.gdp)),maximum+(lastInlier-maximum)*t];
  return <svg className="boxplot" viewBox="0 0 1280 420" role="img" aria-label={step ? "GDP box plot with four high outliers" : "GDP box plot with whiskers showing the full range up to Singapore"}>
    <line className="rule" x1={X(whiskers[0])} x2={X(whiskers[1])} y1={y} y2={y}/>
    {whiskers.map((v,i)=><line className="rule whisker-cap" key={i} x1={X(v)} x2={X(v)} y1={y-20} y2={y+20}/>)}
    <rect x={X(q1)} y={y-42} width={X(q3)-X(q1)} height="84" fill="var(--tint)" stroke="var(--olive)" strokeWidth="2"/>
    <line x1={X(medGDP)} x2={X(medGDP)} y1={y-42} y2={y+42} className="rule"/>
    <text x={(X(q1)+X(q3))/2} y={y-64} textAnchor="middle" className="axis-name">Middle 50%</text>
    {step>=1&&<g className="appear"><line className="deviation" x1={X(fence)} x2={X(fence)} y1="91" y2="308"/><text className="plot-label" x={X(fence)-12} y="109" textAnchor="end">Upper fence</text><text className="tick" x={X(fence)-12} y="137" textAnchor="end">121,964</text></g>}
    {step===0 && <text className="axis-name" textAnchor="end" x={X(maximum)} y={y-42}>Singapore</text>}
    {t>0 && outliers.map((d,i)=>{
      const px=X(d.gdp), above=i%2===0, ly=above?70:278, lx=px+(i===0?-35:i===2?24:0);
      const uncovered=Math.min(1,Math.max(0,(d.gdp-whiskers[1])/3000));
      return <g key={d.code} className="outlier" opacity={uncovered*(step===2?.32:1)}><circle cx={px} cy={y} r="8" fill="var(--accent)"/>
      {step>=1&&<g className="appear"><path d={'M'+px+' '+(y+(above?-12:12))+' L'+lx+' '+(ly+(above?12:-24))} className="leader"/><text x={lx} y={ly} textAnchor="middle" className="axis-name">{d.name}</text></g>}</g>;
    })}
    <line className="gridline" x1={X(0)} x2={X(150000)} y1="326" y2="326"/>
    {[0,25000,50000,75000,100000,125000,150000].map(n=><text className="tick" key={n} x={X(n)} y="359" textAnchor="middle">{fmt(n,true)}</text>)}
    <text className="axis-name" x="640" y="409" textAnchor="middle">GDP per person (international $)</text>
  </svg>;
}
