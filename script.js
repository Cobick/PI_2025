const $ = id => document.getElementById(id);
const money = v => Number(v).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const todayISO = ()=> new Date().toISOString().slice(0,10);

const STORAGE_KEY = 'gw_finance_tx_v1';
let state = { transactions: [] };

function load(){
  const raw = localStorage.getItem(STORAGE_KEY);
  if(raw){ try { state = JSON.parse(raw) } catch { state = {transactions:[]} } }
}
function save(){ localStorage.setItem(STORAGE_KEY, JSON.stringify(state)) }

function addTransaction(tx){
  tx.id = Date.now() + Math.random()*1000;
  state.transactions.push(tx);
  state.transactions.sort((a,b)=> new Date(b.date)-new Date(a.date));
  save(); render();
}

function removeTransaction(id){
  state.transactions = state.transactions.filter(t=>t.id!==id);
  save(); render();
}

function totals(){
  const inc = state.transactions.filter(t=>t.type==='income').reduce((s,t)=>s+Number(t.amount),0);
  const out = state.transactions.filter(t=>t.type==='expense').reduce((s,t)=>s+Number(t.amount),0);
  return {inc,out,balance:inc-out};
}

function categorySummary(){
  const map = {};
  state.transactions.forEach(t=>{
    if(!map[t.category]) map[t.category]=0;
    map[t.category] += t.type==='income' ? Number(t.amount) : -Number(t.amount);
  });
  return map;
}

function balanceTimeline(){
  const map = {};
  const txs = [...state.transactions].sort((a,b)=>new Date(a.date)-new Date(b.date));

  txs.forEach(t=>{
    const m = t.date.slice(0,7);
    if(!map[m]) map[m]=0;
    map[m] += t.type==='income'? Number(t.amount): -Number(t.amount);
  });

  const months = Object.keys(map).sort();
  let cum = 0;
  const labels=[],data=[];
  months.forEach(m=>{ cum+=map[m]; labels.push(m); data.push(cum) });

  return {labels,data};
}

function render(){
  const {inc,out,balance} = totals();
  $("balance").textContent = money(balance);
  $("totalIn").textContent = money(inc);
  $("totalOut").textContent = money(out);
  $("count").textContent = state.transactions.length;

  const list = $("txList");
  list.innerHTML = "";
  state.transactions.forEach(t=>{
    const item = document.createElement("div");
    item.className="txn";

    item.innerHTML = `
      <div class="meta">
        <div class="chip">${t.category}</div>
        <div>
          <strong>${t.desc}</strong>
          <div class="muted">${t.date}</div>
        </div>
      </div>
      <div class="flex">
        <div class="amount ${t.type==="income"?"in":"out"}">${money(t.amount)}</div>
        <button class="btn-ghost" onclick="removeTransaction(${t.id})">Excluir</button>
      </div>
    `;
    list.appendChild(item);
  });

  renderRecent();
  drawPie();
  drawLine();
}

function renderRecent(){
  const el = $("recent");
  el.innerHTML="";
  state.transactions.slice(0,6).forEach(t=>{
    el.innerHTML += `
      <div class="txn">
        <div>
          <strong>${t.desc}</strong>
          <div class="muted">${t.category} • ${t.date}</div>
        </div>
        <div class="amount ${t.type==='income'?'in':'out'}">${money(t.amount)}</div>
      </div>`;
  });
}

// ==== Gráficos ====
// (mesmo código do modelo anterior… caso queira posso compactar)

function drawPie(){ /* ... mesmo código ... */ }
function drawLine(){ /* ... mesmo código ... */ }

// ==== Eventos ====
document.getElementById("form").onsubmit = e=>{
  e.preventDefault();
  const desc = $("desc").value.trim();
  const amount = Number($("amount").value);
  const type = $("type").value;
  const date = $("date").value || todayISO();
  const category = $("category").value;

  if(!desc || !amount) return alert("Preencha todos os campos!");

  addTransaction({desc,amount,type,date,category});
  $("desc").value = "";
  $("amount").value = "";
  $("date").value = "";
};

document.getElementById("clear").onclick = ()=>{
  if(confirm("Limpar todas as transações?")){
    state.transactions=[];
    save(); render();
  }
};

document.getElementById("resetData").onclick = ()=>{
  if(confirm("Apagar dados do localStorage?")){
    localStorage.removeItem(STORAGE_KEY);
    state={transactions:[]};
    render();
  }
};

document.getElementById("exportCSV").onclick = ()=>{
  if(state.transactions.length===0) return alert("Sem dados");
  const header = ["id,type,desc,amount,date,category"];
  const rows = state.transactions.map(t=>`${t.id},${t.type},${t.desc},${t.amount},${t.date},${t.category}`);
  const csv = header.concat(rows).join("\n");
  const blob = new Blob([csv],{type:"text/csv"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download="dados.csv";
  a.click();
};

load();
render();
