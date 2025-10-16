const $ = (id) => document.getElementById(id);
const formatCurrency = (n) => "₹" + Number(n).toLocaleString(undefined, {minimumFractionDigits:2});
const today = () => new Date().toISOString().slice(0,10);

let transactions = JSON.parse(localStorage.getItem("transactions")) || [];

const totalEl = $("total-stipend");
const spentEl = $("total-expense");
const investEl = $("total-investment");
const remainEl = $("remaining");
const listEl = $("transactions-list");
const countEl = $("count");

// Pie chart with 3 types
const pie = new Chart($("pieChart"), {
  type:"doughnut",
  data:{
    labels:["Income","Expense","Investment"],
    datasets:[{
      data:[0,0,0],
      backgroundColor:["#6be3c7","#ff9b9b","#7aa2ff"]
    }]
  },
  options:{ plugins:{ legend:{labels:{color:"#ccc"}} } }
});

// Bar chart + line chart
const trend = new Chart($("barChart"), {
  type: "bar",
  data: {
    labels: [],
    datasets: [
      { label: "Income", data: [], backgroundColor: "#6be3c7" },
      { label: "Expense", data: [], backgroundColor: "#ff9b9b" },
      { label: "Investment", data: [], backgroundColor: "#7aa2ff" },
      {
        label: "Balance",
        type: "line",
        data: [],
        borderColor: "#f5f5f5",
        backgroundColor: "rgba(255,255,255,0.1)",
        fill: true,
        borderWidth: 2,
        tension: 0.35,
        pointRadius: 2,
      },
    ],
  },
  options: {
    responsive: true,
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: { labels: { color: "#ccc", font: { size: 13 } } },
    },
    scales: {
      x: { stacked: true, ticks: { color: "#ccc" }, grid: { color: "rgba(255,255,255,0.05)" } },
      y: { stacked: false, ticks: { color: "#ccc" }, grid: { color: "rgba(255,255,255,0.05)" } },
    },
    animation: { duration: 600, easing: "easeOutQuart" },
  },
});

function save(){ localStorage.setItem("transactions", JSON.stringify(transactions)); }

function refresh(){
  const income = transactions.filter(t=>t.type==="income").reduce((a,t)=>a+t.amount,0);
  const expense = transactions.filter(t=>t.type==="expense").reduce((a,t)=>a+t.amount,0);
  const investment = transactions.filter(t=>t.type==="investment").reduce((a,t)=>a+t.amount,0);

  totalEl.textContent = formatCurrency(income);
  spentEl.textContent = formatCurrency(expense);
  investEl.textContent = formatCurrency(investment);
  remainEl.textContent = formatCurrency(income - expense - investment);

  pie.data.datasets[0].data=[income,expense,investment];
  pie.update();

  const dates=[...new Set(transactions.map(t=>t.date))].sort();
  trend.data.labels = dates;

  let runningBalance = 0;
  trend.data.datasets[0].data = dates.map(d => transactions.filter(t=>t.date===d && t.type==="income").reduce((a,t)=>a+t.amount,0));
  trend.data.datasets[1].data = dates.map(d => transactions.filter(t=>t.date===d && t.type==="expense").reduce((a,t)=>a+t.amount,0));
  trend.data.datasets[2].data = dates.map(d => transactions.filter(t=>t.date===d && t.type==="investment").reduce((a,t)=>a+t.amount,0));
  trend.data.datasets[3].data = dates.map((d,i) => {
    const inc = trend.data.datasets[0].data[i];
    const exp = trend.data.datasets[1].data[i];
    const inv = trend.data.datasets[2].data[i];
    runningBalance += (inc - exp - inv);
    return runningBalance;
  });

  trend.update();

  listEl.innerHTML="";
  transactions.forEach((t,i)=>{
    const tr=document.createElement("tr");
    tr.innerHTML=`<td>${t.title}</td>
      <td class="${t.type}">${formatCurrency(t.amount)}</td>
      <td class="${t.type}">${t.type}</td>
      <td>${t.date}</td>
      <td><button class="btn ghost" data-i="${i}">X</button></td>`;
    listEl.appendChild(tr);
  });
  listEl.querySelectorAll("button").forEach(b=>b.onclick=e=>{
    transactions.splice(e.target.dataset.i,1);
    save();refresh();
  });
  countEl.textContent=transactions.length+" items";
}

$("transaction-form").onsubmit=(e)=>{
  e.preventDefault();
  const t={
    title:$("title").value.trim(),
    amount:+$("amount").value,
    type:$("type").value,
    date:$("date").value||today()
  };
  if(!t.title||!t.amount) return alert("Fill all fields");
  transactions.unshift(t);
  save();refresh();e.target.reset();
};

$("seedBtn").onclick=()=>{
  transactions.unshift(
    {title:"Monthly stipend",amount:25000,type:"income",date:today()},
    {title:"Books",amount:1200,type:"expense",date:today()},
    {title:"Snacks",amount:400,type:"expense",date:today()},
    {title:"Part-time work",amount:5000,type:"income",date:today()},
    {title:"Mutual Funds",amount:2000,type:"investment",date:today()}
  );
  save();refresh();
};

$("exportBtn").onclick=()=>{
  const csv=["title,amount,type,date",...transactions.map(t=>`${t.title},${t.amount},${t.type},${t.date}`)].join("\n");
  const blob=new Blob([csv],{type:"text/csv"});
  const a=document.createElement("a");
  a.href=URL.createObjectURL(blob);
  a.download="transactions.csv";
  a.click();
};

$("clearBtn").onclick=()=>{ if(confirm("Clear all?")){ transactions=[];save();refresh(); } };

$("date").value=today();
refresh();
