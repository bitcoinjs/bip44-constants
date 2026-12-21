const fetch = require('node-fetch')

function columns (line) {
  if (!line.startsWith('|') || !line.endsWith('|')) {
    throw new Error('Malformed SLIP-0044 table row')
  }
  return line.slice(1, -1).split('|').map(entry => entry.trim())
}

function parseRegistry (body) {
  const lines = body.split(/\r?\n/)
  const header = lines.findIndex(line =>
    /^\|\s*Coin type\s*\|\s*Symbol\s*\|\s*Coin name\s*\|\s*$/.test(line))
  if (header < 0 || !/^\|\s*:?-+:?\s*\|\s*:?-+:?\s*\|\s*:?-+:?\s*\|\s*$/.test(lines[header + 1] || '')) {
    throw new Error('Missing SLIP-0044 decimal coin type table')
  }
  const constants = []
  for (const line of lines.slice(header + 2)) {
    if (line.trim() === '') break
    const row = columns(line.trim())
    if (row.length !== 3 || !/^(0|[1-9][0-9]*)$/.test(row[0])) {
      throw new Error('Invalid SLIP-0044 coin type row: ' + line)
    }
    const index = Number(row[0])
    if (!Number.isSafeInteger(index) || index > 0x7fffffff) {
      throw new Error('Out of range SLIP-0044 coin type: ' + row[0])
    }
    if (row[1] === '' && row[2] === '') continue
    // Preserve all registered rows, including duplicate symbols/coin types.
    constants.push([0x80000000 + index, row[1], row[2]])
  }
  if (constants.length === 0) throw new Error('Empty SLIP-0044 table')
  return constants
}

function quote (value) {
  return "'" + value.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'"
}

function formatRegistry (constants) {
  const rows = constants.map(([constant, symbol, name]) =>
    '  [0x' + constant.toString(16).padStart(8, '0') + ', ' + quote(symbol) + ', ' + quote(name) + ']')
  return '// Format for each row:\n// [ constant, coinSymbol, coinName ]\nmodule.exports = [\n' +
    rows.join(',\n') + '\n]\n'
}

module.exports = { parseRegistry, formatRegistry }

if (require.main === module) {
  (async () => {
    const res = await fetch('https://raw.githubusercontent.com/satoshilabs/slips/master/slip-0044.md')
    if (!res.ok) throw new Error('Unable to fetch SLIP-0044: HTTP ' + res.status)
    process.stdout.write(formatRegistry(parseRegistry(await res.text())))
  })().catch(err => {
    console.error(err)
    process.exit(1)
  })
}
