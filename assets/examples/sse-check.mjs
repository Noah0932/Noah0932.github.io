// Node.js 20+ • node sse-check.mjs
// 只提取 SSE 的 data 字段。这里不维护 id、retry、事件类型或自动重连。
import assert from 'node:assert/strict';

async function* readSseData(body, limit = 65536) {
  let line = '', data = [], size = 0, skipLF = false;
  for await (const text of body.pipeThrough(new TextDecoderStream())) {
    for (const ch of text) {
      if (skipLF && ch === '\n') {
        skipLF = false;
        continue;
      }
      skipLF = ch === '\r';
      if (ch !== '\n' && ch !== '\r') {
        if (size + line.length + ch.length > limit) throw new Error('event too large');
        line += ch;
        continue;
      }
      if (line === '') {
        if (data.length) yield data.join('\n');
        data = [];
        size = 0;
      } else if (line === 'data' || line.startsWith('data:')) {
        const value = line === 'data' ? '' : line.slice(5).replace(/^ /, '');
        size += value.length + 1;
        if (size > limit) throw new Error('event too large');
        data.push(value);
      }
      line = '';
    }
  }
  // EOF 不替代空行。未结束的事件不交付。
}

const encode = text => new TextEncoder().encode(text);
function fromChunks(chunks) {
  let index = 0;
  return new ReadableStream({
    pull(controller) {
      if (index < chunks.length) controller.enqueue(chunks[index++]);
      else controller.close();
    }
  });
}
async function collect(chunks, limit) {
  const events = [];
  for await (const value of readSseData(fromChunks(chunks), limit)) events.push(value);
  return events;
}

const bytes = encode('data: 你\n\n');
const pieces = [bytes.slice(0, 7), bytes.slice(7, 10), bytes.slice(10)];
assert.deepEqual(await collect(pieces), ['你']);
assert.deepEqual(await collect(pieces.slice(0, 2)), []);
assert.deepEqual(await collect([encode(': ping\n\ndata: a\ndata: b\n\n')]), ['a\nb']);
assert.deepEqual(await collect([encode('data:\n\ndata:  x\n\n')]), ['', ' x']);
assert.deepEqual(await collect([encode('data: one\r\rdata: two\r\r')]), ['one', 'two']);
await assert.rejects(collect([encode('data: too long\n\n')], 8), /event too large/);
const sample = encode(': ping\r\n\r\ndata: 你\r\ndata: 好\r\n\r\ndata: next\n\n');
for (let cut = 1; cut < sample.length; cut++) {
  assert.deepEqual(await collect([sample.slice(0, cut), sample.slice(cut)]), ['你\n好', 'next']);
}
assert.deepEqual(await collect(Array.from(sample, b => Uint8Array.of(b))), ['你\n好', 'next']);
console.log('SSE OK · ' + (sample.length - 1) + ' split points');
