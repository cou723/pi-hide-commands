import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = process.env.HIDE_COMMANDS_ROOT ?? fileURLToPath(new URL('../', import.meta.url));
const piDir = process.env.PI_PACKAGE_DIR;
if (!piDir) throw new Error('Set PI_PACKAGE_DIR to the Pi lib/pi directory');
const moduleAt = (p) => import(pathToFileURL(join(piDir, p)));
const { loadExtensions } = await moduleAt('node_modules/@earendil-works/pi-coding-agent/dist/core/extensions/loader.js');
const { CombinedAutocompleteProvider } = await moduleAt('node_modules/@earendil-works/pi-tui/dist/autocomplete.js');
const temp = await mkdtemp(join(tmpdir(), 'pi-hide-commands-'));
process.env.PI_CODING_AGENT_DIR = temp;
try {
  await writeFile(join(temp, 'hide-commands.json'), JSON.stringify({commands:['/scoped-models']}));
  const loaded = await loadExtensions([join(root,'extensions/hide-commands/index.ts')], temp);
  assert.deepEqual(loaded.errors, []);
  const extension = loaded.extensions[0];
  assert.equal(extension.commands.size, 0);
  const start = extension.handlers.get('session_start')[0];
  const factories = [];
  const notifications = [];
  const ctx = { hasUI:true, ui:{ addAutocompleteProvider: f=>factories.push(f), notify:(...x)=>notifications.push(x) } };
  await start({},ctx);
  await start({},ctx);
  assert.equal(factories.length,1, 'new sessions must not stack wrappers');
  const base = new CombinedAutocompleteProvider([{name:'scoped-models'},{name:'model'},{name:'settings'}], temp);
  const filtered = factories[0](base);
  const options = {signal:new AbortController().signal};
  const ask = (text, opts=options)=>filtered.getSuggestions([text],0,text.length,opts);
  assert.deepEqual((await ask('/')).items.map(i=>i.value), ['model','settings']);
  assert.equal(await ask('/scop'), null);
  assert.deepEqual((await ask('/model')).items.map(i=>i.value), ['model']);
  const model = (await ask('/model')).items[0];
  assert.deepEqual(filtered.applyCompletion(['/model'],0,6,model,'/model'), base.applyCompletion(['/model'],0,6,model,'/model'));
  assert.equal(filtered.shouldTriggerFileCompletion(['hello'],0,5),base.shouldTriggerFileCompletion(['hello'],0,5));
  // 引数補完・強制ファイル補完は変更しない。
  const sentinel = { prefix:'scoped-models', items:[{value:'scoped-models',label:'scoped-models'}] };
  const stub = {getSuggestions:async()=>sentinel,applyCompletion:()=>({}),triggerCharacters:['#']};
  const wrapped = factories[0](stub);
  assert.equal(await wrapped.getSuggestions(['/model scoped-models'],0,20,options), sentinel);
  assert.equal(await wrapped.getSuggestions(['/scoped-models'],0,14,{...options,force:true}), sentinel);
  assert.deepEqual(wrapped.triggerCharacters,['#']);
  // Pi 1.8.0 は補完のトリガーを集約し、最後の provider に書き戻す。
  wrapped.triggerCharacters = ['#','%'];
  assert.deepEqual(wrapped.triggerCharacters,['#','%']);
  assert.deepEqual(stub.triggerCharacters,['#']);
  assert.deepEqual(notifications,[]);
  console.log('loader and autocomplete checks passed');
} finally { await rm(temp,{recursive:true,force:true}); }
