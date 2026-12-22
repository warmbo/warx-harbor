export function classify(doc, now = Date.now() / 1000) {
  const within = (n, max) => Number.isFinite(n) && n >= 0 && n <= max;
  if (
    doc?.version !== 1 ||
    !Array.isArray(doc.history) ||
    !doc.history.length ||
    doc.history.length > 36
  )
    return "Unknown";
  let prev = 0;
  for (const p of doc.history) {
    if (
      !Number.isInteger(p?.at) ||
      p.at <= prev ||
      p.at > now + 10 ||
      !p.nodes ||
      typeof p.nodes !== "object" ||
      Array.isArray(p.nodes)
    )
      return "Unknown";
    for (const k of ["cpu", "ram", "rx", "tx"])
      if (p[k] !== null && !within(p[k], ["rx", "tx"].includes(k) ? 1e13 : 100))
        return "Unknown";
    for (const v of Object.values(p.nodes))
      if (
        !["ok", "unknown", "error"].includes(v?.state) ||
        (v.state === "ok" ? !within(v.ms, 60000) : v.ms !== null)
      )
        return "Unknown";
    prev = p.at;
  }
  return now - prev > 90 ? "Stale" : "Live";
}
export function reports(data,now=Date.now()/1000){
 const valid=(n,bound)=>Number.isFinite(n)&&n>=0&&n<=bound;
 const fresh=r=>data?.version===1&&Number.isInteger(r?.at)&&now-r.at>=-10&&now-r.at<=240;
 const h=data?.host, f=data?.firewall;
 return {host:fresh(h)&&valid(h.cpu,100)&&valid(h.ram,100)&&valid(h.uptime,1e10)?h:null,
 firewall:fresh(f)&&valid(f.inbound,2e9)&&valid(f.outbound,2e9)?f:null};
}
export const metrics = {
  rx: [
    "Inbound",
    "#55dafa",
    "down",
    "Bytes received per second on the hosting container’s main interface, averaged since the preceding sample.",
  ],
  tx: [
    "Outbound",
    "#c19bff",
    "up",
    "Bytes sent per second across the same interface, including other hosted services.",
  ],
  cpu: [
    "CPU load",
    "#ff98c5",
    "cpu",
    "Share of CPU time busy on the hosting container, excluding idle and I/O wait.",
  ],
  ram: [
    "Memory",
    "#ffbe78",
    "ram",
    "Share of memory in use, based on total minus available memory.",
  ],
};
export function format(k, v) {
  if (!Number.isFinite(v)) return ["—", ""];
  if (k === "cpu" || k === "ram") return [v.toFixed(k === "cpu" ? 1 : 0), "%"];
  if (k === "ms") return [v, "ms"];
  const step = v >= 1e9 ? 3 : v >= 1e6 ? 2 : v >= 1000 ? 1 : 0;
  return [
    Number((v / 1000 ** step).toFixed(1)),
    ["B/s", "KB/s", "MB/s", "GB/s"][step],
  ];
}
export function graph(canvas, values, color) {
  const g = canvas.getContext("2d"),
    w = canvas.width,
    h = canvas.height;
  g.clearRect(0, 0, w, h);
  if (!values.length) return;
  const hi = Math.max(1, ...values.filter(Number.isFinite)),
    lo = Math.min(hi * 0.82, ...values.filter(Number.isFinite));
  const step = (w - 10) / Math.max(1, values.length - 1);
  let prev = null;
  values.forEach((v, i) => {
    if (!Number.isFinite(v)) {
      prev = null;
      return;
    }
    let x = values.length === 1 ? w - 6 : 5 + i * step,
      y = h - 8 - ((h - 17) * (v - lo)) / (hi - lo);
    if (prev) {
      const [px, py] = prev;
      g.beginPath();
      g.moveTo(px, py);
      g.lineTo(x, y);
      g.strokeStyle = color;
      g.lineWidth = 3;
      g.stroke();
      g.lineTo(x, h);
      g.lineTo(px, h);
      g.closePath();
      g.fillStyle = color + "20";
      g.fill();
    }
    if (!prev || i === values.length - 1) {
      g.fillStyle = color;
      g.fillRect(x - 3, y - 3, 6, 6);
    }
    prev = [x, y];
  });
}

// Input: the current city's fresh, ordered public polls. Missing rows are not successes.
export function checkWindow(history,id){
 const changes=[],samples=[],timings=[];let error=0,unknown=0;
 for(const row of history){
  const node=row.nodes?.[id];
  const state=node?.state==='ok'&&Number.isFinite(node.ms)&&node.ms>=0?'ok':node?.state==='error'?'error':'unknown';
  if(state==='ok')timings.push(node.ms);else if(state==='error')error++;else unknown++;
  const last=samples.at(-1);
  if(last&&last.state!==state)changes.push({at:row.at,from:last.state,to:state});
  samples.push({state,at:row.at,ms:state==='ok'?node.ms:null});
 }
 timings.sort((a,b)=>a-b);const n=timings.length;
 return {ok:n,error,unknown,samples,changes:changes.reverse(),median:n?(timings[(n-1)>>1]+timings[n>>1])/2:null,p95:n?timings[Math.ceil(n*.95)-1]:null};
}
