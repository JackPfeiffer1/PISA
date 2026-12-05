import data from './systems.json';

export const mean = xs => xs.reduce((a, b) => a + b, 0) / xs.length;
export function regression(xs, ys) {
  const x0 = mean(xs), y0 = mean(ys);
  let cross = 0, xx = 0, yy = 0;
  xs.forEach((x, i) => {
    cross += (x - x0) * (ys[i] - y0);
    xx += (x - x0) ** 2;
    yy += (ys[i] - y0) ** 2;
  });
  const slope = cross / xx;
  return { slope, r: cross / Math.sqrt(xx * yy), predict: x => y0 + slope * (x - x0) };
}
const logs = data.map(d => Math.log(d.gdp));
const mathFit = regression(logs, data.map(d => d.math));
const screenFit = regression(logs, data.map(d => d.screen));
export const systems = data.map(d => ({
  ...d, spending: d.gdp * d.share / 100,
  dx: d.screen - screenFit.predict(Math.log(d.gdp)),
  dy: d.math - mathFit.predict(Math.log(d.gdp))
}));
export function quartile(xs, p) {
  const sorted = [...xs].sort((a, b) => a - b);
  const index = (xs.length + 1) * p - 1;
  const i = Math.floor(index);
  return sorted[i] + (index - i) * (sorted[i + 1] - sorted[i]);
}
const incomes = systems.map(d => d.gdp);
export const q1 = quartile(incomes, .25), q3 = quartile(incomes, .75), medGDP = quartile(incomes, .5);
export const fence = q3 + 1.5 * (q3 - q1);
export const outliers = systems.filter(d => d.gdp > fence).sort((a, b) => a.gdp-b.gdp);
export const core = systems.filter(d => d.gdp <= fence);
const scores = systems.map(d => d.math);
export const average = mean(scores), median = quartile(scores, .5);
export const sd = Math.sqrt(scores.reduce((sum, y) => sum + (y-average)**2, 0)/(scores.length-1));
export const thresholds = [1,2].map(k => scores.filter(y => Math.abs(y-average) <= k*sd).length);
export const spendMedian = quartile(systems.map(d=>d.spending), .5);
export const observed = [[0,0],[0,0]];
systems.forEach(d=>observed[d.spending > spendMedian ? 0 : 1][d.math > average ? 0 : 1]++);
export const expected = observed.map(row=>row.map((_, j)=>(row[0]+row[1])*(observed[0][j]+observed[1][j])/systems.length));
export const chi = observed.flatMap((row,i)=>row.map((v,j)=>(v-expected[i][j])**2/expected[i][j])).reduce((a,b)=>a+b,0);
export const japan = systems.find(d => d.code === 'JPN');
export const measures = [
  {key:'gdp', label:'GDP per person'}, {key:'spending', label:'Education spending'}, {key:'screen', label:'Screen time'}
].map(m=>({...m, r:regression(systems.map(d=>d[m.key]), scores).r}));
export const adjustedR = regression(systems.map(d=>d.dx),systems.map(d=>d.dy)).r;
