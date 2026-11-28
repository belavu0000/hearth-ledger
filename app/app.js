'use strict';
(() => {
  const categories = ['Housing', 'Groceries', 'Transport', 'Utilities', 'Lifestyle', 'Other'];
  const colors = ['#284f4b', '#88bda2', '#d6b990', '#a4c5c7', '#d9d5ba', '#dce7df'];
  const key = 'hearth-ledger-v1';
  const now = new Date();
  const dateAt = day => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(Math.min(day, now.getDate())).padStart(2, '0')}`;
  const defaults = { transactions: [
    {description:'Paycheck', amount:420000, category:'Other', date:dateAt(1), type:'Income'},
    {description:'Home rent', amount:145000, category:'Housing', date:dateAt(2), type:'Expense'},
    {description:'Neighborhood market', amount:12845, category:'Groceries', date:dateAt(5), type:'Expense'},
    {description:'Electric & water', amount:16420, category:'Utilities', date:dateAt(8), type:'Expense'},
    {description:'Fuel up', amount:5600, category:'Transport', date:dateAt(11), type:'Expense'},
    {description:'Coffee & catch up', amount:1850, category:'Lifestyle', date:dateAt(14), type:'Expense'},
    {description:'Weekly groceries', amount:9640, category:'Groceries', date:dateAt(17), type:'Expense'}
  ], budgets:{Housing:150000, Groceries:50000, Transport:25000, Utilities:25000, Lifestyle:20000, Other:15000}, goal:{saved:185000,target:500000} };
  let state;
  try { const stored = JSON.parse(localStorage.getItem(key)); state = stored && Array.isArray(stored.transactions) && stored.budgets && stored.goal ? stored : structuredClone(defaults); } catch (_) { state = structuredClone(defaults); }
  const $ = id => document.getElementById(id);
  const money = cents => new Intl.NumberFormat('en-US', {style:'currency',currency:'USD',minimumFractionDigits:2,maximumFractionDigits:2}).format(cents / 100);
  const parseAmount = value => { if (!/^\d+(?:\.\d{1,2})?$/.test(value)) return null; const [whole, fraction = ''] = value.split('.'); const cents = Number(whole) * 100 + Number((fraction + '00').slice(0,2)); return Number.isSafeInteger(cents) && cents > 0 && cents <= 10000000000 ? cents : null; };
  const el = (tag, className, value) => { const node = document.createElement(tag); if (className) node.className = className; if (value !== undefined) node.textContent = value; return node; };
  const save = next => {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      state = next;
      $('save-error').hidden = true;
      $('save-status').textContent = '';
      window.setTimeout(() => { $('save-status').textContent = 'Saved to this device.'; }, 50);
      return true;
    } catch (_) {
      $('save-status').textContent = '';
      $('save-error').textContent = 'Your change could not be saved on this device. Please check your browser storage and try again.';
      $('save-error').hidden = false;
      return false;
    }
  };
  const month = () => `${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
  const current = () => state.transactions.filter(t => t.date.startsWith(month()));
  const total = (items, type) => items.filter(t => t.type === type).reduce((sum,t) => sum + t.amount,0);
  const spent = category => current().filter(t => t.type === 'Expense' && t.category === category).reduce((sum,t) => sum+t.amount,0);
  function row(t) { const r=el('div','transaction-row'); const icon=el('span','transaction-icon',t.type==='Income'?'↙':({Housing:'⌂',Groceries:'♧',Transport:'↗',Utilities:'☼',Lifestyle:'✳',Other:'◇'}[t.category] || '◇')); const details=el('div','transaction-details'); details.append(el('strong','',t.description),el('small','',`${t.category} · ${new Date(t.date+'T12:00:00').toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'})}`)); r.append(icon,details,el('span','transaction-amount'+(t.type==='Income'?' positive':''),(t.type==='Income'?'+':'−')+money(t.amount))); return r; }
  function fillRows(target, list) { target.replaceChildren(); if (!list.length) target.append(el('p','empty','No transactions found.')); else list.forEach(t => target.append(row(t))); }
  function budgetItem(category, detailed) { const used=spent(category), limit=state.budgets[category] || 0; const item=el('div',detailed?'budget-list-item':'budget-item'); const line=el('div','budget-line'); line.append(el('strong','',category),el('span','',`${money(used)} / ${money(limit)}`)); const bar=el('div','progress'); const fill=el('span'); fill.style.width = `${limit ? Math.min(100,used/limit*100) : used ? 100 : 0}%`; bar.append(fill); item.append(line,bar); if(detailed && used>limit) item.append(el('p','error',`${money(used-limit)} over your limit`)); return item; }
  function render() {
    const items=current(), income=total(items,'Income'), expenses=total(items,'Expense');
    $('income').textContent=money(income); $('expenses').textContent=money(expenses); $('remaining').textContent=money(income-expenses); $('donut-total').textContent=money(expenses);
    const breakdown=$('breakdown'); breakdown.replaceChildren(); let angle=0; const stops=[];
    categories.forEach((c,i)=>{const amount=spent(c); if(!amount) return; const start=angle; angle+=amount/expenses*100; stops.push(`${colors[i]} ${start}% ${angle}%`); const line=el('div','legend-row'); const dot=el('span','dot'); dot.style.background=colors[i]; line.append(dot,el('span','',c),el('strong','',money(amount))); breakdown.append(line);});
    if(!expenses) breakdown.append(el('p','empty','No spending this month.')); $('donut').style.background=stops.length?`conic-gradient(${stops.join(',')})`:'#e8eee9';
    const sorted=[...state.transactions].sort((a,b)=>b.date.localeCompare(a.date)); fillRows($('recent'),sorted.slice(0,4)); const query=$('search').value.trim().toLowerCase(); fillRows($('transaction-list'),sorted.filter(t=>`${t.description} ${t.category} ${t.type}`.toLowerCase().includes(query)));
    $('budget-snapshot').replaceChildren(...categories.slice(0,3).map(c=>budgetItem(c,false))); $('budget-list').replaceChildren(...categories.map(c=>budgetItem(c,true)));
    $('budget-fields').replaceChildren(...categories.map(c=>{const label=el('label','',c); const input=el('input'); input.type='number'; input.min='0'; input.max='100000000'; input.step='0.01'; input.name=c; input.required=true; input.value=(state.budgets[c]/100).toFixed(2); label.append(input); return label;}));
    const {saved,target}=state.goal; $('goal-saved').textContent=money(saved); $('goal-target').textContent=money(target); $('goal-bar').style.width=`${Math.min(100,saved/target*100)}%`; $('goal-percent').textContent=`${Math.round(saved/target*100)}% saved`; $('goal-left').textContent= saved>=target?'Goal reached!':`${money(target-saved)} to go`;
  }
  function route(){const id=location.hash.slice(1); const active=['overview','transactions','budgets','goals'].includes(id)?id:'overview'; document.querySelectorAll('.view').forEach(view=>view.hidden=view.id!==active); document.querySelectorAll('[data-route]').forEach(link=>{if(link.dataset.route===active) link.setAttribute('aria-current','page'); else link.removeAttribute('aria-current');}); $('crumb').textContent=active.toUpperCase(); document.title=`${active[0].toUpperCase()+active.slice(1)} — Hearth Ledger`;}
  categories.forEach(c=>{const option=el('option','',c); if(c==='Other') option.selected=true; $('transaction-category').append(option);});
  $('transaction-form').elements.date.value=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`;
  $('open-transaction').addEventListener('click',()=>{$('transaction-form-wrap').hidden=false; $('transaction-form').elements.description.focus();}); $('close-transaction').addEventListener('click',()=>{$('transaction-form-wrap').hidden=true; $('open-transaction').focus();});
  $('transaction-form').addEventListener('submit',event=>{event.preventDefault(); const f=event.currentTarget.elements; const amount=parseAmount(f.amount.value); const description=f.description.value.trim(); if(!description||!amount||!f.date.value){$('transaction-error').textContent='Enter a description, a valid amount, and a date.'; return;} const next=structuredClone(state); next.transactions.push({description,amount,category:f.category.value,date:f.date.value,type:f.type.value}); if(save(next)){event.currentTarget.reset(); f.date.value=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}-${String(now.getDate()).padStart(2,'0')}`; $('transaction-error').textContent=''; $('transaction-form-wrap').hidden=true; render(); $('open-transaction').focus();}});
  $('budget-form').addEventListener('submit',event=>{event.preventDefault(); const next=structuredClone(state); for(const c of categories){const value=event.currentTarget.elements[c].value; const amount=value==='0'||/^0\.0{1,2}$/.test(value)?0:parseAmount(value); if(amount===null){$('budget-error').textContent='Enter a valid limit for each category.'; return;} next.budgets[c]=amount;} if(save(next)){ $('budget-error').textContent=''; render(); }});
  $('goal-form').addEventListener('submit',event=>{event.preventDefault(); const amount=parseAmount(event.currentTarget.elements.amount.value); if(!amount || !Number.isSafeInteger(state.goal.saved+amount)){$('goal-error').textContent='Enter a valid amount.';return;} const next=structuredClone(state); next.goal.saved+=amount; if(save(next)){event.currentTarget.reset(); $('goal-error').textContent=''; render();}});
  $('search').addEventListener('input',()=>{const q=$('search').value.trim().toLowerCase(); fillRows($('transaction-list'),[...state.transactions].sort((a,b)=>b.date.localeCompare(a.date)).filter(t=>`${t.description} ${t.category} ${t.type}`.toLowerCase().includes(q)));});
  document.querySelector('.skip-link').addEventListener('click', event => {
    event.preventDefault();
    $('main-content').focus();
    $('main-content').scrollIntoView();
  });
  window.addEventListener('hashchange', route);
  route();
  render();
})();
