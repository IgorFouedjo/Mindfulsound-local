import { parseScript } from './src/parser';
console.log(JSON.stringify(parseScript("Stop. [pause 2] Stand up now."), null, 2));
console.log(JSON.stringify(parseScript("Stop.\n\n[pause 2]\n\nStand up now."), null, 2));
console.log(JSON.stringify(parseScript("[breath]"), null, 2));
