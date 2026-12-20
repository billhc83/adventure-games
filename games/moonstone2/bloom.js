// The Bloom Hall's rules as plain data (docs/heartwood-bloom.md), so the hall and tools/check-bloomhall.mjs read one table.
// No imports: the check runs it in plain node.

// What each bed is like. The Streambed is only wet once the sluice is open (see `bedProps`).
export const BEDS = { Sunbed: ['open', 'sun'], Streambed: ['wet'], Shadebed: ['dark'], Hivebed: ['hum', 'shade', 'warm'] };
// What each flower wants, and what it cannot stand.
export const WANTS = { hushbell: { needs: ['open', 'sun'], not: ['hum'] }, nightnod: { needs: ['hum'], not: [] },
                       starwort: { needs: ['dark'], not: [] }, seapink: { needs: ['wet'], not: [] } };
// The year in order: spring, summer, autumn, winter.
export const ORDER = ['seapink', 'hushbell', 'nightnod', 'starwort'];
export const SEASONS = ['spring', 'summer', 'autumn', 'winter'];

// The properties a bed has right now: the stream bed is dry until the sluice is open.
export const bedProps = (bed, sluiceOpen) => bed === 'Streambed' && !sluiceOpen ? [] : BEDS[bed];
// Does this flower open in this bed (it only sulks otherwise)?
export const suits = (flower, bed, sluiceOpen) => {
  const have = bedProps(bed, sluiceOpen), w = WANTS[flower];
  return w.needs.every(n => have.includes(n)) && !w.not.some(n => have.includes(n));
};

// The pollen given so far, after one more delivery: the right next flower adds, anything else clears it. Returns the new list;
// four in order is the bud opening (the caller checks the length).
export const nextPollen = (have, flower) => flower === ORDER[have.length] ? [...have, flower] : [];
