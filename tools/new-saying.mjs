import { randomUUID } from 'node:crypto';
import { readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';

const [text, ...extraArgs] = process.argv.slice(2);

if (!text?.trim() || extraArgs.length > 0) {
  console.error('请输入一段非空正文：npm run saying -- "正文"');
  process.exitCode = 1;
} else {
  const dataFile = new URL('../source/_data/sayings.json', import.meta.url);
  const tempFile = new URL(`.sayings-${randomUUID()}.tmp`, dataFile);

  try {
    const sayings = JSON.parse(readFileSync(dataFile, 'utf8'));
    if (!Array.isArray(sayings)) {
      throw new Error('说说数据必须是 JSON 数组');
    }

    const date = new Date().toISOString();
    sayings.push({ date, text });
    writeFileSync(tempFile, `${JSON.stringify(sayings, null, 2)}\n`, { flag: 'wx' });
    renameSync(tempFile, dataFile);
    console.log('已保存到 source/_data/sayings.json。');
  } catch (error) {
    console.error(`未能保存说说：${error.message}`);
    process.exitCode = 1;
  } finally {
    rmSync(tempFile, { force: true });
  }
}
