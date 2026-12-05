import React from 'react';
import {Scatter,Distribution,BoxPlot} from './charts';
import {systems, core, average, median, sd, thresholds, measures, adjustedR, regression, japan, observed, expected, chi} from './stats';

const pic = name => import.meta.env.BASE_URL+'media/'+name+'.jpg';
export function Photo({name,alt,position,className=''}) {
  return <figure className={'photo '+className}><img src={pic(name)} alt={alt} style={{objectPosition:position}} draggable="false"/></figure>;
}
function Ear({children}) {return <p className="ear">{children}</p>}
function Metric({over,value,unit,detail}) {
  return <div className="metric" key={String(value)+over}><Ear>{over}</Ear><h2 className="number">{value}{unit&&<small>{unit}</small>}</h2>{detail&&<p className="detail">{detail}</p>}</div>;
}
function PlotSpread({children,figure,theme=''}) {
  return <div className={'page plot-spread '+theme}><div className="plot-story">{children}</div><div className="plot">{figure}</div></div>;
}
function Hook({s}) {
  if(s===0)return <div className="page hero"><div className="hero-copy"><Ear>PISA 2022</Ear><h1>The scrolling<br/><em>advantage?</em></h1><p className="detail">Screen time and math performance</p></div><Photo name="phone" alt="A hand rests on a smartphone at a wooden table" position="50% center"/></div>;
  return <PlotSpread figure={<Scatter/>}>{s===1?<Metric over="Across 71 education systems" value="+0.51" detail="Correlation with math score"/>:<div className="reveal"><Ear>The first impression</Ear><h2>A case for<br/><em>scrolling?</em></h2></div>}</PlotSpread>;
}
function Study({s}) {
  return <div className="page study"><Photo name="classroom" alt="Sunlight falls across desks in a classroom in Vietnam" position="center 54%"/><div className="study-copy">{s===0?<div className="reveal"><Ear>International assessment</Ear><h2>PISA <em>2022</em></h2><p className="study-age"><b>15</b><span>years old</span></p><p className="detail">Mathematics assessment</p></div>:<div className="reveal"><Ear>Predicting math scores</Ear><h2>Three inputs</h2><div className="type-list"><span>GDP per person</span><span>Public spending on education</span><span>Leisure screen time</span></div></div>}</div></div>;
}
const canada=systems.find(d=>d.code==='CAN');
function DataSources({s}) {
  const fields=[['Math score',canada.math.toFixed(0)+' points'],['Leisure screen time',canada.screen.toFixed(2)+' hours/day'],['GDP per person','Int$ '+Math.round(canada.gdp).toLocaleString('en-US')],['Education spending',canada.share.toFixed(2)+'% of GDP']];
  return <div className="page source-spread"><div className="source-story" key={s}>
    <Ear>{['Student assessment and questionnaire','Economic data','Complete observations'][s]}</Ear>
    {s<2?<><h2>{s===0?'OECD':'World Bank'}</h2><p className="detail">{s===0?'PISA 2022':'Education expenditure from the UNESCO Institute for Statistics.'}</p></>:<Metric over="" value="71" detail="Education systems with all four measures"/>}</div>
    <div className="record"><div className="record-title"><span>Canada</span><span>2022 study</span></div>{fields.map(([label,val],i)=><div key={label} className={'record-row '+(s===0&&i>1?'unfilled':s===1&&i<2?'quiet':'')}><span>{label}</span><b>{s===0&&i>1?'—':val}</b></div>)}</div></div>;
}
function Methods({s}) {
  return <div className="page method"><div className="method-copy" key={s}><Ear>{s?'Comparing economies':'Original analysis'}</Ear><h2>{s?<>Purchasing<br/><em>power</em></>:<>From data<br/>to <em>figure</em></>}</h2></div>
    <div className={'method-print '+(s?'currency':'codepaper')} key={'print'+s}>{s?<><div className="print-label">International dollar</div><div className="currency-mark">Int<span>$</span></div><div className="print-bottom">One unit of purchasing power</div></>:<><div className="print-label">Python</div><pre><span>from</span> statistics <span>import</span> mean<br/><br/>scores = [row[<i>"math"</i>]<br/>          <span>for</span> row <span>in</span> systems]<br/>mean(scores)</pre><div className="print-bottom">Figures drawn with Matplotlib</div></>}</div></div>;
}
function Descriptives({s}) {
  const v=[Math.round(average),Math.round(median),Math.round(sd)][s];
  return <PlotSpread figure={<Distribution marker={['Mean','Median',null][s]} band={s===2?1:0}/>}>
    <Metric over={['Mean math score','Median math score','Standard deviation'][s]} value={v} detail={['PISA points','The middle system','Points on either side of the mean'][s]}/></PlotSpread>;
}
function Shape({s}) {
  return <PlotSpread figure={<Distribution normal band={s}/>}>{s===0?<div className="reveal"><Ear>Distribution of scores</Ear><h2>A dip in<br/>the <em>middle</em></h2><p className="detail">Dashed curve shows a normal reference</p></div>:<Metric over={s===1?'Within one standard deviation':'Within two standard deviations'} value={(100*thresholds[s-1]/71).toFixed(1)} unit="%" detail={thresholds[s-1]+' of 71 systems. A normal curve gives about '+(s===1?'68%.':'95%.')}/>}</PlotSpread>;
}
function Ranking({s, recap=false}) {
  const percent=!recap&&s===1;
  return <div className={'page ranks '+(recap?'olive-bg':'')}><div className="rank-heading" key={s}><Ear>{recap?'What predicts math scores?':'Three single-predictor models'}</Ear><h2>{recap?'The findings':percent?'Explained variation':s===2?'A narrow lead':'The correlations'}</h2></div><div className="rank-rows">{measures.map((m,i)=>{
    const isAdjusted=recap&&s===2&&i===2, v=isAdjusted?adjustedR:m.r, hidden=recap&&i>s, muted=!recap&&s===2&&i>0;
    return <div className={'rank-row '+(hidden?'hidden-row':'')+(muted?' faded':'')} key={m.key}><div className="rank-name">{m.label}{isAdjusted&&<span>After GDP adjustment</span>}</div><div className="ruler"><i style={{width:100*(percent?v*v:v)+'%'}}/></div><div className="rank-value">{isAdjusted&&<del>0.508</del>}{percent?(v*v*100).toFixed(1)+'%':v.toFixed(3)}</div></div>
  })}</div><p className="rank-unit">{percent?'Share of variation in math scores (R²)':'Pearson correlation with math score (r)'}</p></div>;
}
const gdpR=measures[0].r;
const logR=regression(systems.map(d=>Math.log(d.gdp)),systems.map(d=>d.math)).r;
const trimmedR=regression(core.map(d=>d.gdp),core.map(d=>d.math)).r;
function GDP({s}) {
  return <PlotSpread figure={<Scatter x="gdp" fit={s===4?'log':'line'} residual={s===1||s===2} focus={[null,'JPN','QAT','SGP',null][s]}/>}>
    <Metric over={['GDP per person','Japan','Qatar','Singapore','Logarithmic fit'][s]} value={[gdpR.toFixed(2),'+92','−129','575',logR.toFixed(2)][s]} detail={['Correlation with math score','Points above the straight-line prediction','Points below the straight-line prediction','Highest math score in the sample','Correlation of math score with log GDP'][s]}/></PlotSpread>;
}
function Outliers({s}) {
  return <div className="page wide"><div className="wide-head" key={s}><Ear>GDP per person</Ear><h2>{['The middle half','Beyond the fence','Four systems aside'][s]}</h2><p className="detail">{['Distribution across 71 education systems','Upper quartile + 1.5 × interquartile range','A temporary exclusion to test their influence'][s]}</p></div><BoxPlot step={s}/></div>;
}
function Sensitivity({s}) {
  return <PlotSpread figure={<Scatter x="gdp" trim={s===1} showOutliers={s!==1}/>}>
    <Metric over={['All 71 systems','67 systems','All 71 restored'][s]} value={(s===1?trimmedR:gdpR).toFixed(3)} detail={s===2?'Full-sample correlation':'GDP and math score (r)'}/></PlotSpread>;
}
function ChiSquare({s}) {
  if(s===4)return <div className="page odds"><div><Ear>If the groupings were independent</Ear><p className="odds-intro">One chance in over</p><h2>3 <em>billion</em></h2><p className="detail">of a chi-square statistic this large or larger.</p></div></div>;
  return <div className="page contingency"><div className="cont-title" key={s}><Ear>Education spending and math scores</Ear><h2>{['Two dividing lines','Under independence','The actual counts','An unlikely split'][s]}</h2></div>
    <div className="cont-body"><div className="cont-note" key={s}>{s===0?<><h3>Int$ 1,724</h3><p>Median spending per person</p><h3>439.3</h3><p>Mean score</p></>:s===3?<><h3>χ² = {chi.toFixed(2)}</h3><p>1 degree of freedom</p><p>Reject independence at α = 0.01</p></>:<><h3>{s===1?'Expected':'Observed'}</h3><p>{s===1?'Counts if the two groupings were independent.':'Each education system counts once.'}</p></>}</div>
    <table className="matrix"><caption>Math score</caption><thead><tr><th>Spending</th><th>Above mean</th><th>At or below</th></tr></thead><tbody>{observed.map((row,i)=><tr key={i}><th>{i===0?'Higher':'Lower¹'}</th>{row.map((v,j)=><td key={j} className={s>=2&&i===j?'diag':''}><span key={s===0?'blank':s===1?'exp':'obs'}>{s===0?'—':s===1?expected[i][j].toFixed(2):v}</span>{s>=2&&<small>expected {expected[i][j].toFixed(2)}</small>}</td>)}</tr>)}</tbody></table></div>
    <p className="matrix-foot">¹ Includes spending equal to the median.</p></div>;
}
function ScreenReturn({s}) {
  const adjusted=s>=4;
  if(s===2)return <div className="page residual-pair"><div className="wide-head"><Ear>Two predictions at Japan’s GDP</Ear><h2>What wealth predicts</h2></div><div className="paired">{[['screen','Leisure screen time'],['math','Math score']].map(([y,caption])=><div key={y}><h3>{caption}</h3><Scatter x="gdp" y={y} fit="log" focus="JPN" residual/><p className="predicted">{y==='screen'?'Predicted 2.51 hours/day':'Predicted 458.0 points'}</p></div>)}</div></div>;
  return <PlotSpread figure={s===1?<Scatter x="gdp" y="screen" fit="log"/>:<Scatter x={adjusted?'dx':'screen'} y={adjusted?'dy':'math'} focus={s===3||s===4?'JPN':null} guides={s===4}/>}>
    {s===0?<Metric over="The original screen-time result" value="0.508" detail="Correlation with math score"/>:s===1?<div className="reveal"><Ear>A shared predictor</Ear><h2>Wealth<br/>and <em>hours</em></h2></div>:s===3||s===4?<div className="reveal" key={s}><Ear>Japan</Ear><h2 className="smaller">{s===3?'The observation':'The residuals'}</h2><dl className="residual-dl"><div><dt>{s===3?'Daily screen time':'Screen time minus fit'}</dt><dd>{s===3?japan.screen.toFixed(2):'−'+Math.abs(japan.dx).toFixed(2)} h</dd></div><div><dt>{s===3?'Math score':'Math score minus fit'}</dt><dd>{s===3?japan.math.toFixed(1):'+'+japan.dy.toFixed(1)} pts</dd></div></dl></div>:<Metric over="After accounting for GDP" value={adjustedR.toFixed(3)} detail="Correlation between the two residuals"/>}</PlotSpread>;
}
function Causation({s}) {
  if(s)return <div className="page study individual"><Photo name="classroom" alt="Desks in a classroom" position="56% 73%"/><div className="study-copy"><Ear>Unit of analysis</Ear><h2>One system.<br/><em>One student?</em></h2><p className="detail">The data describe system averages.</p></div></div>;
  return <div className="page confound"><Ear>Interpreting the association</Ear><h2>A common <em>factor</em></h2><div className="fork"><div className="fork-top">National wealth</div><svg aria-hidden="true" viewBox="0 0 800 100"><path d="M400 0 V36 Q400 48 388 48 H162 Q150 48 150 60 V98 M400 30 V36 Q400 48 412 48 H638 Q650 48 650 60 V98" fill="none" stroke="currentColor" strokeWidth="2"/></svg><div className="fork-bottom"><span>Leisure screen time</span><span>Math score</span></div></div></div>;
}
function Close({s}) {
  if(s>=3)return <div className="page last-joke"><div className="joke-inner"><Ear>{s===3?'One last statistic':'Source check'}</Ear><h2>83<small>%</small></h2><p className="detail" key={s}>{s===3?'of statistics are made up.':'Including this one.'}</p></div></div>;
  return <div className={'page editorial end-'+s}><Photo name="phone" alt="The smartphone from the opening" position="50% 53%"/><div className="editorial-type" key={s}><Ear>{['One possible headline','The missing comparison','Before you trust the headline'][s]}</Ear>{s===0?<h2>Scroll more.<br/><em>Score higher?</em></h2>:s===1?<><h2>0.508 <em>→</em> 0.120</h2><p className="detail">Raw correlation to GDP-adjusted correlation</p></>:<h2>What’s outside<br/><em>the frame?</em></h2>}</div></div>;
}
const sources=[
  ['OECD','PISA 2022 database','https://www.oecd.org/en/data/datasets/pisa-2022-database.html'],
  ['World Bank','GDP per capita, purchasing power parity','https://data.worldbank.org/indicator/NY.GDP.PCAP.PP.CD'],
  ['UNESCO UIS via World Bank','Government expenditure on education','https://data.worldbank.org/indicator/SE.XPD.TOTL.GD.ZS']
];
function Sources(){return <div className="page sources"><div><h2>Sources</h2><div className="bibliography">{sources.map(([name,title,url])=><a key={name} href={url} target="_blank" rel="noreferrer"><strong>{name}</strong><span>{title}</span></a>)}</div></div><Photo name="library" alt="Books and greenery in a reading room" position="center"/></div>}
export const sections = [
  ['The scrolling advantage?',3,Hook],['The study',2,Study],['The dataset',3,DataSources],['Methods',2,Methods],
  ['Descriptive statistics',3,Descriptives],['Distribution',3,Shape],['Three predictors',3,Ranking],['GDP and math',5,GDP],
  ['The GDP outliers',3,Outliers],['Testing their influence',3,Sensitivity],['Testing independence',5,ChiSquare],['Back to screen time',6,ScreenReturn],
  ['Correlation and causation',2,Causation],['The findings',3,props=><Ranking {...props} recap/>],['The headline',5,Close],['Sources',1,Sources]
];
