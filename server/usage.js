const os = require('os');
const path = require('path');
const readline = require('readline');
const { spawn } = require('child_process');
const cfg = require('./config');

const IDLE_MS = 20000;
const OLLAMA_DIR = path.dirname(cfg.OLLAMA_EXE).toLowerCase();
const COMFY_DIR = path.resolve(cfg.COMFY_DIR).toLowerCase();

const GROUPS = [
    { key: 'ollama', name: 'Ollama' },
    { key: 'comfy', name: 'ComfyUI' },
    { key: 'whisper', name: 'Whisper' },
    { key: 'lora', name: 'LoRA training' },
    { key: 'render', name: 'Renderer' },
    { key: 'other', name: 'Other AI tools' },
    { key: 'dashboard', name: 'Dashboard server' },
];

const q = (s) => s.replace(/'/g, "''");

// loops inside one PowerShell so each sample is cheap
const SCRIPT = `
$ProgressPreference = 'SilentlyContinue'
$root = ${process.pid}
$ai = '${q(path.resolve(cfg.AI_DIR))}'.TrimEnd('\\') + '\\'
$ol = '${q(path.dirname(cfg.OLLAMA_EXE))}'.TrimEnd('\\') + '\\'
$pat = 'ComfyUI[\\\\/]+main\\.py|scripts[\\\\/]+align\\.py|sdxl_train_network|scripts[\\\\/]+lora[\\\\/]+\\w+\\.mjs'
$smi = Get-Command nvidia-smi -ErrorAction SilentlyContinue
while ($true) {
  if (-not (Get-Process -Id $root -ErrorAction SilentlyContinue)) { break }
  $all = Get-CimInstance Win32_Process
  $kids = @{}
  foreach ($p in $all) {
    $k = [int]$p.ParentProcessId
    if (-not $kids.ContainsKey($k)) { $kids[$k] = New-Object System.Collections.ArrayList }
    [void]$kids[$k].Add([int]$p.ProcessId)
  }
  $tree = @{}
  $stack = New-Object System.Collections.Stack
  $stack.Push($root)
  while ($stack.Count) {
    $id = $stack.Pop()
    $tree[$id] = $true
    if ($kids.ContainsKey($id)) { foreach ($c in $kids[$id]) { if ($c -ne $PID -and -not $tree.ContainsKey($c)) { $stack.Push($c) } } }
  }
  $procs = @(foreach ($p in $all) {
    $id = [int]$p.ProcessId
    if ($id -eq $PID) { continue }
    $exe = [string]$p.ExecutablePath
    $cmd = [string]$p.CommandLine
    $mine = $tree.ContainsKey($id)
    if ($mine -or ($exe -and ($exe.StartsWith($ai, 'OrdinalIgnoreCase') -or $exe.StartsWith($ol, 'OrdinalIgnoreCase'))) -or $cmd -match $pat) {
      [pscustomobject]@{ pid = $id; exe = $exe; cmd = $cmd; ram = [int64]$p.WorkingSetSize; cpu = [int64]$p.KernelModeTime + [int64]$p.UserModeTime; tree = $mine }
    }
  })
  $ids = @{}
  foreach ($p in $procs) { $ids[$p.pid] = $true }
  $vram = @{}
  foreach ($m in Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUProcessMemory) {
    if ($m.Name -match '^pid_(\\d+)_' -and $ids.ContainsKey([int]$matches[1])) { $vram[$matches[1]] = [int64]$vram[$matches[1]] + [int64]$m.DedicatedUsage }
  }
  $gpu = $null
  if ($smi) {
    $g = @(& nvidia-smi --query-gpu=memory.used,memory.total,utilization.gpu,name --format=csv,noheader,nounits)[0] -split ',\\s*'
    $gpu = @{ used = [int64]$g[0] * 1MB; total = [int64]$g[1] * 1MB; util = [int]$g[2]; name = $g[3] }
  }
  [Console]::Out.WriteLine((ConvertTo-Json -Compress -Depth 4 -InputObject @{ t = [DateTime]::UtcNow.Ticks; procs = $procs; vram = $vram; gpu = $gpu }))
  Start-Sleep -Milliseconds 800
}
`;

const classify = (p) => {
    const cmd = p.cmd || '';
    const exe = (p.exe || '').toLowerCase();
    if (/scripts[\\/]+align\.py/i.test(cmd)) return 'whisper';
    if (/sdxl_train_network|lora-env|scripts[\\/]+lora[\\/]/i.test(cmd + exe)) return 'lora';
    if (/ComfyUI[\\/]+main\.py/i.test(cmd) || exe.startsWith(COMFY_DIR)) return 'comfy';
    if (exe.startsWith(OLLAMA_DIR)) return 'ollama';
    if (p.pid === process.pid) return 'dashboard';
    return p.tree ? 'render' : 'other';
};

let child = null;
let latest = null;
let prevCpu = new Map();
let prevT = 0;
let lastAsk = 0;

const onSample = (line) => {
    let s;
    try {
        s = JSON.parse(line);
    } catch {
        return;
    }
    const cores = os.cpus().length;
    const dt = prevT ? s.t - prevT : 0;
    const cpuNow = new Map();
    const groups = Object.fromEntries(GROUPS.map((g) => [g.key, { ...g, procs: 0, cpu: 0, ram: 0, vram: 0, names: new Set() }]));
    for (const p of s.procs || []) {
        if (p.tree && /[\\/](conhost|powershell)\.exe$/i.test(p.exe || '')) continue;
        const g = groups[classify(p)];
        cpuNow.set(p.pid, p.cpu);
        const before = prevCpu.get(p.pid);
        g.procs++;
        g.names.add(path.basename(p.exe || p.cmd || '?'));
        g.ram += p.ram;
        g.vram += Number(s.vram?.[p.pid] || 0);
        if (dt > 0 && before != null) g.cpu += Math.max(0, ((p.cpu - before) / dt / cores) * 100);
    }
    prevCpu = cpuNow;
    prevT = s.t;
    const list = Object.values(groups);
    const sum = (k) => list.reduce((a, g) => a + g[k], 0);
    latest = {
        at: Date.now(),
        cores,
        groups: list.map((g) => ({ ...g, cpu: Math.round(g.cpu * 10) / 10, names: [...g.names] })),
        total: { cpu: Math.round(sum('cpu') * 10) / 10, ram: sum('ram'), vram: sum('vram') },
        machine: { ram: os.totalmem(), freeRam: os.freemem() },
        gpu: s.gpu,
    };
};

const ensure = () => {
    lastAsk = Date.now();
    if (child || process.platform !== 'win32') return;
    child = spawn(
        'powershell.exe',
        ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(SCRIPT, 'utf16le').toString('base64')],
        { windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] },
    );
    readline.createInterface({ input: child.stdout }).on('line', onSample);
    child.on('exit', () => {
        child = null;
        prevT = 0;
    });
};

setInterval(() => {
    if (child && Date.now() - lastAsk > IDLE_MS) stopSampler();
}, 5000).unref();

const stopSampler = () => {
    if (child) child.kill();
    child = null;
};

const getUsage = () => {
    ensure();
    if (process.platform !== 'win32') return { unsupported: true };
    return latest && Date.now() - latest.at < 10000 ? latest : null;
};

module.exports = { getUsage, stopSampler };
