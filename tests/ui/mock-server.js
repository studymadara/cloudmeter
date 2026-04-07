'use strict'

const http = require('http')
const fs   = require('fs')
const path = require('path')

// --ai flag → /api/config returns aiProvider: "anthropic"
const AI_MODE = process.argv.includes('--ai')
const PORT    = 9999

const DASHBOARD_HTML = path.resolve(__dirname, '../../clients/node/src/dashboard.html')

const MOCK_PROJECTIONS = {
  meta: {
    provider: 'AWS', region: 'us-east-1', targetUsers: 10000,
    pricingDate: '2025-01', pricingSource: 'static',
  },
  projections: [
    {
      route: 'GET /api/export/pdf',
      projectedMonthlyCostUsd: 340.00,
      projectedCostPerUserUsd: 0.034,
      observedRps: 2.1, projectedRps: 210,
      medianDurationMs: 820, medianCpuMs: 410,
      recommendedInstance: 'c6i.large',
      exceedsBudget: true,
      costCurve: [
        { users: 100,     monthlyCostUsd: 3.4    },
        { users: 500,     monthlyCostUsd: 17     },
        { users: 1000,    monthlyCostUsd: 34     },
        { users: 5000,    monthlyCostUsd: 170    },
        { users: 10000,   monthlyCostUsd: 340    },
        { users: 50000,   monthlyCostUsd: 1700   },
        { users: 100000,  monthlyCostUsd: 3400   },
        { users: 500000,  monthlyCostUsd: 17000  },
        { users: 1000000, monthlyCostUsd: 34000  },
      ],
    },
    {
      route: 'GET /api/users/:id',
      projectedMonthlyCostUsd: 42.00,
      projectedCostPerUserUsd: 0.0042,
      observedRps: 15.3, projectedRps: 1530,
      medianDurationMs: 45, medianCpuMs: 12,
      recommendedInstance: 't3.medium',
      exceedsBudget: false,
      costCurve: [
        { users: 100,     monthlyCostUsd: 0.42  },
        { users: 1000,    monthlyCostUsd: 4.2   },
        { users: 10000,   monthlyCostUsd: 42    },
        { users: 100000,  monthlyCostUsd: 420   },
        { users: 1000000, monthlyCostUsd: 4200  },
      ],
    },
  ],
  summary: {
    totalProjectedMonthlyCostUsd: 382.00,
    anyExceedsBudget: true,
    warmupMetricsExcluded: 0,
  },
}

const MOCK_STATS = {
  stats: [
    {
      route: 'GET /api/export/pdf', requests: 150,
      p50CostUsd: 0.000034, p95CostUsd: 0.000098, p99CostUsd: 0.00021,
      varianceRatio: 2.88, varianceWarning: true,
    },
    {
      route: 'GET /api/users/:id', requests: 842,
      p50CostUsd: 0.0000042, p95CostUsd: 0.0000055, p99CostUsd: 0.0000071,
      varianceRatio: 1.31, varianceWarning: false,
    },
  ],
}

let isRecording = false

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*')

  if (req.method === 'GET' && req.url === '/') {
    fs.readFile(DASHBOARD_HTML, (err, data) => {
      if (err) { res.writeHead(500); res.end('dashboard.html not found'); return }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' })
      res.end(data)
    })
    return
  }

  if (req.method === 'GET' && req.url === '/api/projections') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(MOCK_PROJECTIONS))
    return
  }

  if (req.method === 'GET' && req.url === '/api/stats') {
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify(MOCK_STATS))
    return
  }

  if (req.method === 'GET' && req.url === '/api/config') {
    const provider = AI_MODE ? 'anthropic' : null
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ aiProvider: provider }))
    return
  }

  if (req.method === 'POST' && req.url === '/api/recording/start') {
    isRecording = true
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ status: 'recording' }))
    return
  }

  if (req.method === 'POST' && req.url === '/api/recording/stop') {
    isRecording = false
    res.writeHead(200, { 'Content-Type': 'application/json' })
    res.end(JSON.stringify({ status: 'stopped' }))
    return
  }

  res.writeHead(404)
  res.end()
})

server.listen(PORT, '127.0.0.1', () => {
  console.log(`[mock-server] listening on http://127.0.0.1:${PORT} (ai=${AI_MODE})`)
})
