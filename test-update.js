const assert = require('assert')
const vm = require('vm')
const { parseRegistry, formatRegistry } = require('./update')

const header = '| Coin type | Symbol | Coin name |\n| --- | --- | --- |\n'
const body = 'Registry\n\n' + header +
  '| 0 | BTC | Bitcoin |\n' +
  '| 1 | | Testnet (all coins) |\n' +
  "| 1019 | DUP | Coin's name, with comma |\n" +
  '| 1019 | DUP2 | Second |\n' +
  '| 2222 | CWEB | Coinweb |\n' +
  '| 2223 | TRI | Triangles |\n' +
  '| 2224 | | |\n' +
  '| 2147483647 | LAST | Last |\n\n## Libraries\n'
const rows = parseRegistry(body)
assert.deepStrictEqual(rows, [
  [0x80000000, 'BTC', 'Bitcoin'],
  [0x80000001, '', 'Testnet (all coins)'],
  [0x800003fb, 'DUP', "Coin's name, with comma"],
  [0x800003fb, 'DUP2', 'Second'],
  [0x800008ae, 'CWEB', 'Coinweb'],
  [0x800008af, 'TRI', 'Triangles'],
  [0xffffffff, 'LAST', 'Last']
])
assert.deepStrictEqual(parseRegistry(body.replace(/\n/g, '\r\n')), rows)
const sandbox = { module: {} }
vm.runInNewContext(formatRegistry(rows), sandbox)
assert.deepStrictEqual(JSON.parse(JSON.stringify(sandbox.module.exports)), rows)
for (const invalid of [
  'Not a registry',
  header,
  header + '| 2147483648 | INVALID | Overflow |',
  header + '| -1 | BAD | Negative |',
  header + '| 1.5 | BAD | Fraction |',
  header + '| 02 | BAD | Leading zero |',
  header + '| 1 | BAD | Extra | Column |',
  header + '| 1 | BTC | Bitcoin |\nnot a table row'
]) {
  assert.throws(() => parseRegistry(invalid), Error)
}
console.log('SLIP-0044 parser/format tests passed')
