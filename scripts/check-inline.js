const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const html = fs.readFileSync(path.join(__dirname, '..', 'www', 'index.html'), 'utf8');
const blocks = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)];
for (let i = 0; i < blocks.length; i++) {
  const file = path.join(os.tmpdir(), `pantazis-inline-${i}.js`);
  fs.writeFileSync(file, blocks[i][1]);
  const result = spawnSync(process.execPath, ['--check', file], { stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
  fs.unlinkSync(file);
}
console.log(`Checked ${blocks.length} inline JavaScript blocks.`);
