// node tests/build-fit-check.cjs writes an offline, standalone browser test to the temporary directory.
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const studio = fs.readFileSync(path.join(__dirname, '..', 'Fit Folio 코디 스튜디오.html'), 'utf8');
const suite = fs.readFileSync(path.join(__dirname, 'fit-pairs.js'), 'utf8');
const startup = studio.lastIndexOf("document.querySelector('main').inert=true;");
if (startup < 0) throw Error('Could not find the studio startup');
const runner = `
s=structuredClone(fresh);
migrateOuterSlot();
const output=document.createElement('pre');
output.style.cssText='position:fixed;inset:0;background:white;padding:3em;z-index:10000';
document.body.append(output);
const update=()=>{output.textContent=JSON.stringify(window.fitPairAudit||{status:'이미지 준비 중'},null,2)};
const pulse=setInterval(update,500);
checkFitPairs().then(update).catch(error=>{output.textContent=error.stack}).finally(()=>clearInterval(pulse));
`;
const file = path.join(os.tmpdir(), 'fitfolio-stock-pair-check.html');
fs.writeFileSync(file, studio.slice(0, startup)+suite+runner+'</script></html>');
console.log(pathToFileURL(file).href);
