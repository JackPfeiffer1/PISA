import React from 'react';
import {mean, regression, systems} from './stats';
import {Scatter} from './charts';
import {useReveal} from './useReveal';

function standardize(values) {
  const center = mean(values);
  const spread = Math.sqrt(values.reduce((total, v) => total + (v - center) ** 2, 0) / (values.length - 1));
  return values.map(value => (value - center) / spread);
}

// Removing a growing share of each fitted value gives an actual intermediate
// cloud. On standardised axes its fitted slope is its Pearson correlation.
function adjustedFrame(t) {
  const hours = standardize(systems.map(d => d.screen - t * (d.screen - d.dx)));
  const scores = standardize(systems.map(d => d.math - t * (d.math - d.dy)));
  return {hours, scores, r: regression(hours, scores).r};
}
const raw = adjustedFrame(0);
const adjusted = adjustedFrame(1);
const minutesPerDoubling = 60 * Math.LN2 * regression(systems.map(d=>d.logGDP),systems.map(d=>d.screen)).slope;
const X = value => 386 + value * 92;
const Y = value => 322 - value * 90;
const ticks = [-2, 0, 2];
function fittedSegment(frame) {
  const left = Math.min(...frame.hours), right = Math.max(...frame.hours);
  return {x1:X(left), y1:Y(left * frame.r), x2:X(right), y2:Y(right * frame.r)};
}

function CorrelationPlot({frame, progress, final}) {
  const line = fittedSegment(frame);
  const original = fittedSegment(raw);
  return <svg viewBox="0 0 770 642" role="img" aria-label="Math and leisure screen time across 71 education systems, measured in standard deviations">
    <text className="axis-name" x="77" y="35">{final?'Math score residual':'Math score'} (standard deviations)</text>
    {ticks.map(v=><g key={v}>
      <line className={v===0?'zero':'gridline'} x1="75" x2="700" y1={Y(v)} y2={Y(v)}/>
      <text className="tick" x="59" y={Y(v)+6} textAnchor="end">{v}</text>
      <text className="tick" x={X(v)} y="594" textAnchor="middle">{v}</text>
    </g>)}
    <line className="zero" x1={X(0)} x2={X(0)} y1="47" y2="576"/>
    <text className="axis-name" x="385" y="630" textAnchor="middle">{final?'Screen-time residual':'Leisure screen time'} (standard deviations)</text>
    <line {...original} className="original-slope" opacity={progress*.92}/>
    {systems.map((d,i)=><circle className="system-point" key={d.code} cx={X(frame.hours[i])} cy={Y(frame.scores[i])} r="5.7"><title>{d.name}</title></circle>)}
    <line {...line} className="live-slope"/>
    <circle className="slope-tip" cx={line.x2} cy={line.y2} r={4.5+3*Math.sin(progress*Math.PI)}/>
  </svg>;
}

export function ScreenReturn({s}) {
  const final = s === 3;
  const progress = useReveal(final, 1480, 180);
  const t = final ? progress : 0;
  if (s===1 || s===2) {
    const both = s===2;
    return <div className="page residual-pair">
      <div className="wide-head" key={s}><p className="ear">{both?'Subtract what GDP predicts':'Back to screen time'}</p>
        <h2>{both?'Two sets of leftovers':'Wealth and screen time'}</h2></div>
      <div className={'paired predictions '+(both?'both':'first')}>
        <div><h3>Leisure screen time</h3><Scatter x="logGDP" y="screen" showDistances={both}/></div>
        {both?<div className="reveal"><h3>Math score</h3><Scatter x="logGDP" y="math" showDistances/></div>:
        <div className="prediction-aside"><p className="ear">For each doubling of GDP per person</p><h3>+{Math.round(minutesPerDoubling)} <em>min</em></h3><p className="detail">Predicted daily leisure screen time</p></div>}
      </div>
      {both&&<p className="residual-caption">Residual = observed value − predicted value</p>}
    </div>;
  }
  const frame = t===0 ? raw : t===1 ? adjusted : adjustedFrame(t);
  return <div className={'page plot-spread correlation-spread '+(final?'adjusting':'')}>
    <div className="plot-story">
      <p className="ear">{final?'After accounting for GDP':'Screen time and math'}</p>
      <div className="correlation-value" aria-label={'Correlation '+frame.r.toFixed(3)}><i>r =</i><span>{frame.r.toFixed(3)}</span></div>
      <p className="detail">{final?'Correlation of the leftovers':'Correlation before adjustment'}</p>
      <div className="fit-key" aria-hidden={!final} style={{opacity:final?t:0}}><span>Original fit (0.508)</span><span>GDP-adjusted fit</span></div>
    </div>
    <div className="plot"><CorrelationPlot frame={frame} progress={t} final={final}/></div>
  </div>;
}
