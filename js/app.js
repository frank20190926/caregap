'use strict';
(() => {
  const $ = id => document.getElementById(id);
  const money = sen => (sen / 100).toLocaleString('en-MY', {minimumFractionDigits:2, maximumFractionDigits:2});
  const digits = n => n.toLocaleString('en-MY', {maximumFractionDigits:1});
  const text = (id, value) => { $(id).textContent = value; };
  const reasonText = {
    upper_scenario: 'Longest-wait scenario selected. Full reserve only.',
    outside_malaysia: 'Outside Malaysia: unvalidated region. Full reserve only.',
    unvalidated_profile_count: 'This exact profile count has no validated tier. Full reserve only.',
    manual_confirmation_required: 'Full reserve applies. Confirm to see the reference split.',
    complete:'All listings adopted. The ledger includes settled care only.',
    active: 'AUXILIARY reference from an exploratory backtest. The full reserve stays in place.'
  };
  const upperRisk = {5:['34.8%','27.2%'], 10:['51.0%','38.3%'], 20:['56.1%','38.3%']};
  let profiles = SyntheticProfiles.preset(10), plan = null, receipt = null, pending = null, nextId = 20;
  let balances = new Map(), quickDays = 3;
  const existing = id => balances.get(id) || 0;
  const current = id => profiles.find(p => p.id === $(id).value);
  const expected = p => Portfolio.expected(CareGap.predict(CareGapModel,p).p);
  const profileNodes = new Map();

  const openListings = () => profiles.filter(p=>!p.settled);
  const animalCount = n=>n+' animal'+(n===1?'':'s');
  const amountText = n=>'MYR '+money(n).replace(/\.00$/,'');
  const held = p=>existing(p.id)+(pending?.id===p.id?pending.amount:0);
  function view(manager) {
    $('donor').hidden=manager;
    $('manager').hidden=!manager;
    $('donor-view').setAttribute('aria-pressed',String(!manager));
    $('manager-view').setAttribute('aria-pressed',String(manager));
    scrollTo(0,0);
  }
  $('manager-view').onclick=()=>view(true);
  $('donor-view').onclick=()=>view(false);
  $('review').onclick=()=>{view(true);$('settlement-fields').scrollIntoView({block:'center'});};
  $('undo').onclick=()=>$('cancel-pledge').click();
  let timer;
  function toast(message) {
    text('toast',message);$('toast').hidden=false;
    clearTimeout(timer);timer=setTimeout(()=>{$('toast').hidden=true;},3500);
  }
  function donorCards() {
    const rate=plan?.daily_cost_sen || 0;
    const cards=$('cards');
    cards.replaceChildren();
    const live=openListings();
    text('donor-intro',live.length?(rate?amountText(rate)+' per animal each day. Choose a listing to try a pledge. No money changes hands.':'Set a positive daily cost in Shelter Manager View.'):'All animals are home. This scenario is complete.');
    $('waiting').hidden=!pending;
    if(pending) text('thanks',amountText(pending.amount)+' held for '+pending.id+'. Settle or undo this pledge before the next one.');
    for(const p of live.slice().sort((a,b)=>Number(b.index===1)-Number(a.index===1))) {
      const card=document.createElement('article'),q=p.Quantity,cap=q*30*rate,funds=held(p);
      const amount=Math.min(3*rate,cap-funds);
      const kind=p.Type===1?(p.Age<12?'puppy':'dog'):(p.Age<12?'kitten':'cat');
      const title=q===1?p.id:p.id+' & '+(q-1)+(q>2?' friends':' friend');
      const line=p.Health===1?['Settling in with a full bowl and a quiet bed.','Learning to trust the hands that bring breakfast.','A soft blanket makes bedtime easier.','Finding comfort in a familiar feeding routine.'][p.index%4]:p.Health===2?'A sore paw needs rest and daily checks.':'A deep wound needs close attention.';
      card.id='pet-'+p.index;
      card.innerHTML=`${portrait(p)}
        <div class="card-body"><small>Synthetic demo listing</small>
        <h2>${title}</h2><div class="traits">${animalCount(q)} · ${q===1?kind:kind==='puppy'?'puppies':kind+'s'} · ${p.Age} month${p.Age===1?'':'s'} old</div>
        <p>${line}</p>
        <div class="raised"><b>${amountText(funds)} raised</b><span>of ${amountText(cap)}</span></div>
        <div class="track"><div style="width:${cap?100*funds/cap:0}%"></div></div>
        <div class="goals">${[7,14,30].map(day=>`<div><strong>Day ${day}</strong>${amountText(q*rate*day)}</div>`).join('')}</div>
        <button class="primary give">${pending?.id===p.id?'Pledged '+amountText(pending.amount):amount?'Pledge '+amountText(amount):rate?'Fully funded':'Rate required'}</button>
        <button class="share">Copy share link</button></div>`;
      const give=card.querySelector('.give');
      give.disabled=!!pending||!amount;
      give.onclick=()=>{
        if(p.settled||pending||!plan)return;
        $('ledger-profile').value=p.id;
        $('ledger-profile').onchange();
        $('pledge').value=(amount/100).toFixed(2);
        $('ledger-form').requestSubmit();
        if(pending) {$('waiting').scrollIntoView({block:'start'});}
      };
      card.querySelector('.share').onclick=async()=>{
        const link=new URL(location.href);
        link.hash='pet-'+[p.index,p.Type,p.Age,p.Quantity,p.singleGender,p.Health,p.Vaccinated,p.Sterilized].join('-');
        try {await navigator.clipboard.writeText(link.href);toast('Demo link copied for '+p.id);}
        catch {toast('Copy this demo link: '+link.href);}
      };
      cards.append(card);
    }
  }
  function note(message, error = false) {
    text('ledger-note',message);
    $('ledger-note').classList.toggle('error',error);
  }
  function clearReceipt(message = 'Choose a listing and record a pledge.') {
    receipt = null;
    $('receipt-content').hidden = true;
    note(message);
  }
  function resetFunding() {
    pending = null;
    balances = new Map();
    quickDays = 3;
    $('policy').value='refund';
    $('day').value=12;
    $('ledger-profile').selectedIndex=0;
    clearReceipt('New funding scenario. Choose a listing and record a pledge.');
  }
  function featureInput(p, key, title, choices) {
    const label = document.createElement('label');
    label.textContent = title;
    const el = document.createElement(Array.isArray(choices[0]) ? 'select' : 'input');
    if (el.tagName === 'SELECT') {
      for (const [value,name] of choices) el.add(new Option(name,value));
    } else {
      el.type = 'number';
      [el.min,el.max] = choices;
      el.step = 1;
      el.required = true;
    }
    el.value = p[key];
    el.dataset.feature = key;
    el.setAttribute('aria-label',p.id+' '+title);
    el.addEventListener('change', () => {
      if (!el.checkValidity()) {el.value = p[key]; return;}
      if (Number(el.value) === p[key]) return;
      p[key] = Number(el.value);
      if (key === 'Type') p.Breed1 = p.Type === 1 ? 307 : 266;
      if (key === 'Quantity') {
        p.Gender = p.Quantity > 1 ? 3 : p.singleGender;
        updateLedgerOptions();
      }
      $('confirm').checked = false;
      updateBudget();
      updateProfile(p);
      if (key === 'Quantity') updatePledge(true);
    });
    label.append(el);
    return label;
  }
  function updateProfile(p) {
    const nodes = profileNodes.get(p.id);
    nodes.estimate.textContent = digits(p.expected_days);
    nodes.defaults.textContent = 'Other model inputs · Breed 1 '+p.Breed1+' · Breed 2 '+p.Breed2+
      ' · Gender '+p.Gender+' · Colors '+p.Color1+'/'+p.Color2+'/'+p.Color3+
      ' · Maturity size '+p.MaturitySize+' · Fur length '+p.FurLength+
      ' · Dewormed '+p.Dewormed+' · Adoption fee '+p.Fee+' · State '+p.State;
  }
  function renderProfiles() {
    $('profile-list').replaceChildren();
    profileNodes.clear();
    const yesNo = [[1,'Yes'],[2,'No'],[3,'Unsure']];
    for (const p of profiles) {
      const row = document.createElement('div');
      row.className = 'profile';
      const name = document.createElement('div');
      const b = document.createElement('b');
      b.textContent = p.id;
      const small = document.createElement('small');
      small.textContent = p.settled?'Adopted · settled · MYR '+money(existing(p.id)):'Synthetic demo listing';
      name.append(b,small);
      const exp = document.createElement('div');
      exp.className = 'expected';
      const estimate = document.createElement('b'), caption = document.createElement('small');
      caption.textContent = 'Est. days / animal';
      exp.append(estimate,caption);
      const remove = document.createElement('button');
      remove.textContent = 'Remove';
      remove.setAttribute('aria-label','Remove '+p.id);
      remove.disabled = p.settled || profiles.length === 1 || held(p)>0 || pending?.id===p.id;
      remove.onclick = () => {
        profiles = profiles.filter(x => x !== p);
        newPortfolio(false);
      };
      const defaults = document.createElement('div');
      defaults.className = 'defaults';
      row.append(name, featureInput(p,'Type','Species',[[1,'Dog'],[2,'Cat']]),
        featureInput(p,'Age','Age (months)',[0,255]), featureInput(p,'Quantity','Animals',[1,20]),
        featureInput(p,'Health','Health',[[1,'Healthy'],[2,'Minor injury'],[3,'Serious injury']]),
        featureInput(p,'Vaccinated','Vaccinated',yesNo), featureInput(p,'Sterilized','Sterilized',yesNo),
        exp, remove, defaults);
      if(p.settled) for (const input of row.querySelectorAll('input,select')) input.disabled=true;
      profileNodes.set(p.id,{estimate,defaults});
      $('profile-list').append(row);
    }
  }
  function options(select,items,previous) {
    select.replaceChildren(...items.map(p => new Option(p.id+' · '+p.Quantity+' animal'+(p.Quantity===1?'':'s'),p.id)));
    if (items.some(p => p.id === previous)) select.value = previous;
  }
  function updateLedgerOptions() {
    options($('ledger-profile'),openListings(),$('ledger-profile').value);
    options($('target'),openListings().filter(x => x !== current('ledger-profile')),$('target').value);
    $('target').disabled = !$('target').options.length;
    $('policy').querySelector('[value="roll"]').disabled = !$('target').options.length;
    if (!$('target').options.length) $('policy').value = 'refund';
  }
  function updateProgress() {
    const closed=profiles.filter(p=>p.settled).reduce((a,p)=>a+existing(p.id),0);
    const funded=profiles.reduce((a,p)=>a+held(p),0);
    const goal=closed+(plan?.full_sen||0);
    text('funded-money',plan?'MYR '+money(funded):'—');
    text('goal-amount',plan?'MYR '+money(goal):'—');
    for(const [id,d] of [['week',7],['fortnight',14]])text(id,plan?amountText(closed+d*plan.animal_count*plan.daily_cost_sen):'—');
    $('funded-bar').style.width=(goal?100*funded/goal:openListings().length?0:100)+'%';
    text('funding-note','Open listings plus settled care. Each adopted listing counts only at the amount used for care.');
    $('rate').disabled=!!pending||profiles.some(p=>p.settled||held(p)>0);
    for(const p of profiles) {
      const row=profileNodes.get(p.id)?.defaults.parentElement;
      if(!row)continue;
      const locked=p.settled||held(p)>0||pending?.id===p.id;
      row.querySelector('button').disabled=locked||profiles.length===1;
      row.querySelector('[data-feature=Quantity]').disabled=locked;
    }
    donorCards();
  }
  function updateTarget() {
    $('target-fields').hidden = $('policy').value !== 'roll';
    const p = current('target');
    $('target-existing').disabled = !p || $('policy').value !== 'roll';
    if (!p || !plan) return;
    $('target-existing').max = (p.Quantity*30*plan.daily_cost_sen/100).toFixed(2);
    $('target-existing').value = (existing(p.id)/100).toFixed(2);
    text('target-room','Remaining target cap · MYR '+money(Portfolio.remainingCap(p,plan.daily_cost_sen,existing(p.id))));
  }
  function updatePledge(resetAmount = false) {
    const p = current('ledger-profile');
    const enabled = Boolean(plan && p);
    $('pledge-action').disabled = !enabled || Boolean(pending);
    $('settlement-fields').disabled = !enabled || !pending;
    for (const id of ['ledger-profile','source-existing','pledge']) $(id).disabled = !enabled || Boolean(pending);
    if (!enabled) {
      text('ledger-cap',p?'Check the daily rate.':'All listings settled.');
      $('source-existing').value=$('pledge').value='';
      for (const button of $('quick').children) button.disabled = true;
      updateProgress();
      return;
    }
    const rate = plan.daily_cost_sen, cap = p.Quantity*30*rate;
    const room = Portfolio.remainingCap(p,rate,existing(p.id));
    $('source-existing').max = (cap/100).toFixed(2);
    $('source-existing').value = (existing(p.id)/100).toFixed(2);
    $('pledge').max = (room/100).toFixed(2);
    for (const button of $('quick').children) {
      const days = Number(button.dataset.days), amount = days*rate;
      button.querySelector('span').textContent = 'MYR '+money(amount);
      button.disabled = Boolean(pending) || amount > room;
      button.setAttribute('aria-pressed',String(quickDays === days));
    }
    if (resetAmount) {
      const amount = Math.min((quickDays || 3)*rate,room);
      $('pledge').value = (amount/100).toFixed(2);
      if (amount !== quickDays*rate) {
        quickDays = null;
        for (const button of $('quick').children) button.setAttribute('aria-pressed','false');
      }
    }
    text('ledger-cap',animalCount(p.Quantity)+' × 30 days · MYR '+money(cap)+' full care cap. Remaining pledge room MYR '+money(room)+'.');
    updateTarget();
    updateProgress();
  }
  function updateBudget() {
    try {
      const rate = Portfolio.cents($('rate').value);
      profiles.forEach(p => {p.expected_days = expected(p);});
      const live=openListings();
      plan = live.length ? Portfolio.budget(live,rate,{region:$('region').value,confirmed:$('confirm').checked,upper:$('upper').checked},ValidatedSizes) :
        {profile_count:0,animal_count:0,full_sen:0,full_days:0,reference_days:0,flexible_days:0,daily_cost_sen:rate,lock_reason:'complete'};
    } catch (error) {
      plan = null;
      $('risk-figures').hidden=true; text('ref-source','Rate required');
      text('reason','Enter a valid daily cost (0–99999.99 MYR).');
      for (const id of ['full-money','full-days','counts']) text(id,'—');
      text('ref-money','Not opened');text('flex-money','Not opened');
      text('ref-days','Full reserve applies');text('flex-days','Nothing to release');
      text('status','Full reserve');
      $('confirm').disabled = true;
      $('ref-bar').style.width = '100%';$('flex-bar').style.width = '0%';
      updatePledge();
      return;
    }
    const active = plan.status === 'reference_active';
    $('confirm').disabled = !active && plan.lock_reason !== 'manual_confirmation_required';
    text('ref-source',active?plan.profile_count+'-listing tier · ×'+plan.multiplier+' · avg shortage '+(100*ValidatedSizes.tiers[plan.profile_count].shortage).toFixed(1)+'%':plan.lock_reason==='manual_confirmation_required'?'Tick the box below to see it':'Unavailable for this setup');
    text('status',active?'Reference shown':'Full reserve');
    text('reason',reasonText[plan.lock_reason]);
    text('full-money',money(plan.full_sen));
    text('full-days',digits(plan.full_days));
    text('counts',plan.profile_count+' listing'+(plan.profile_count===1?'':'s')+' / '+animalCount(plan.animal_count));
    text('ref-money',active?'MYR '+money(plan.reference_sen):'Not opened');
    text('flex-money',active?'MYR '+money(plan.flexible_sen):'Not opened');
    const displayedRef = Math.round(plan.reference_days*10)/10;
    text('ref-days',active?digits(displayedRef)+' animal-days':'Full reserve applies');
    text('flex-days',active?digits(plan.full_days-displayedRef)+' animal-days':'Nothing to release');
    $('ref-bar').style.width = 100*plan.reference_days/(plan.full_days||1)+'%';
    $('flex-bar').style.width = 100*plan.flexible_days/(plan.full_days||1)+'%';
    const outside=$('region').value!=='Malaysia';
    const risk = !outside && upperRisk[plan.profile_count];
    $('risk-figures').hidden = !risk;
    if (risk) { text('risk-short',risk[0]); text('risk-loss',risk[1]); }
    text('risk-title',outside?'No backtest outside Malaysia':risk?'If waits run long: '+plan.profile_count+'-profile backtest':'No backtest for '+plan.profile_count+' profiles');
    text('upper-note','Keep the full 30 days.');
    for (const button of $('presets').children) button.setAttribute('aria-pressed',String(Number(button.dataset.k)===profiles.length));
    $('add').disabled = profiles.length >= 50;
    updatePledge();
  }
  function newPortfolio(reset=true) {
    $('confirm').checked = false;
    if(reset) resetFunding();
    renderProfiles();
    if(reset)$('ledger-profile').replaceChildren();
    updateLedgerOptions();
    updateBudget();
    for (const p of profiles) updateProfile(p);
    updatePledge(true);
  }
  $('presets').onclick = e => {
    if (!e.target.dataset.k) return;
    profiles = SyntheticProfiles.preset(Number(e.target.dataset.k)); nextId = 20;
    newPortfolio();
  };
  $('add').onclick = () => { profiles.push(SyntheticProfiles.make(nextId++)); newPortfolio(false); };
  $('region').onchange = $('upper').onchange = () => { $('confirm').checked = false; updateBudget(); };
  $('confirm').onchange = updateBudget;
  $('rate').oninput = () => {
    resetFunding(); $('confirm').checked = false; updateBudget(); updatePledge(true);
  };
  $('ledger-profile').onchange = () => {
    clearReceipt(); quickDays = 3; updateLedgerOptions(); updatePledge(true);
  };
  $('policy').onchange = $('target').onchange = updateTarget;
  $('quick').onclick = e => {
    const button = e.target.closest('button[data-days]');
    if (!button || button.disabled) return;
    quickDays = Number(button.dataset.days);
    updatePledge(true);
  };
  $('pledge').oninput = () => {
    quickDays = null;
    for (const button of $('quick').children) button.setAttribute('aria-pressed','false');
  };
  function changeExisting(inputId, selectId) {
    const p = current(selectId), input = $(inputId);
    if (!p || !plan || !input.checkValidity()) {
      note('Enter an existing pledge within the listing cap.',true);
      return;
    }
    try {
      balances.set(p.id,Portfolio.cents(input.value));
      updatePledge(inputId === 'source-existing');
      if (!pending) clearReceipt();
    } catch (error) { note(error.message,true); }
  }
  $('source-existing').onchange = () => changeExisting('source-existing','ledger-profile');
  $('target-existing').onchange = () => changeExisting('target-existing','target');
  function appendValue(label,value) {
    const box = document.createElement('div'), caption = document.createElement('small'), number = document.createElement('strong');
    caption.textContent = label; number.textContent = value;
    box.append(caption,number); $('receipt-totals').append(box);
  }
  function renderEvents(events) {
    $('event-list').replaceChildren();
    for (const event of events) {
      const row = document.createElement('div'); row.className = 'event-row';
      for (const value of ['Day '+event.day+' · '+event.action,'MYR '+money(event.amount_sen),'Held '+money(event.balance_sen)]) {
        const cell = document.createElement('span'); cell.textContent = value; row.append(cell);
      }
      $('event-list').append(row);
    }
  }
  $('ledger-form').onsubmit = e => {
    e.preventDefault();
    if (!plan || pending || !current('ledger-profile') || current('ledger-profile').settled) return;
    try {
      const p = current('ledger-profile'), amount = Portfolio.cents($('pledge').value);
      const prior = Portfolio.cents($('source-existing').value);
      if (prior !== existing(p.id)) balances.set(p.id,prior);
      if (amount > Portfolio.remainingCap(p,plan.daily_cost_sen,prior)) throw new RangeError('Pledge exceeds remaining care cap.');
      if(!amount && !prior && plan.daily_cost_sen)throw new RangeError('Enter a positive pledge.');
      pending = {id:p.id,amount};
      receipt = null;
      note(p.id+' · Simulated pledge recorded');
      $('receipt-totals').replaceChildren();
      appendValue('Pledged','MYR '+money(amount));
      appendValue('Held for care','MYR '+money(amount));
      renderEvents([{day:0,action:'Pledge',amount_sen:amount,balance_sen:amount}]);
      text('ledger-balance','Awaiting simulated adoption · held MYR '+money(amount));
      $('receipt-content').hidden = false;
      for (const button of document.querySelectorAll('.exports button')) button.disabled = true;
      updatePledge();
    } catch (error) { note(error.message,true); updateProgress(); }
  };
  $('cancel-pledge').onclick = () => {
    pending = null;
    clearReceipt('Sandbox pledge cancelled.');
    updatePledge(true);
  };
  $('settle-action').onclick = () => {
    if (!plan || !pending) return;
    if (!$('day').reportValidity() || !$('target-existing').reportValidity()) return;
    try {
      const p = profiles.find(x => x.id===pending.id);
      const target = $('policy').value==='roll'?current('target'):null;
      const prior = target ? Portfolio.cents($('target-existing').value) : 0;
      if (target && prior > target.Quantity*30*plan.daily_cost_sen) throw new RangeError('Existing amount exceeds target cap.');
      receipt = Portfolio.settle(plan,p,Number($('day').value),pending.amount,$('policy').value,target,prior,existing(p.id));
      p.settled=true;
      balances.set(p.id,receipt.source_after_sen);
      if (target) balances.set(target.id,receipt.target_after_sen);
      pending = null;
      note(p.id+' · Entire group adopted on day '+receipt.completion_day);
      $('receipt-totals').replaceChildren();
      for (const [label,key] of [['Pledged','pledged_sen'],['Care funded','care_sen'],['Refunded','refund_sen'],['Transferred','transfer_sen']]) appendValue(label,'MYR '+money(receipt[key]));
      if(receipt.source_existing_sen) {
        appendValue('Prior care','MYR '+money(receipt.prior_care_sen));
        appendValue('Prior refund','MYR '+money(receipt.prior_refund_sen));
      }
      if(receipt.unfunded_care_sen) appendValue('Unfunded care','MYR '+money(receipt.unfunded_care_sen));
      appendValue('Used animal-days',receipt.used_animal_days);
      appendValue('Remaining animal-days',receipt.remaining_animal_days);
      renderEvents(receipt.events);
      text('ledger-balance','Balance MYR '+money(receipt.balance_sen)+' · Reconciled');
      $('receipt-content').hidden = false;
      for (const button of document.querySelectorAll('.exports button')) button.disabled = false;
      newPortfolio(false);
    } catch (error) { note(error.message,true); }
  };
  function download(format) {
    if (!receipt) return;
    const data = format==='json'?JSON.stringify(receipt,null,2)+'\n':Portfolio.csv(receipt);
    const url = URL.createObjectURL(new Blob([data],{type:format==='json'?'application/json':'text/csv'}));
    const a = document.createElement('a');
    a.href = url; a.download = 'caregap-sandbox.'+format; a.click();
    setTimeout(() => URL.revokeObjectURL(url),1000);
  }
  $('json-export').onclick = () => download('json');
  $('csv-export').onclick = () => download('csv');
  const shared=/^#pet-(\d{1,6})-([12])-(\d{1,3})-(\d{1,2})-([12])-([123])-([123])-([123])$/.exec(location.hash);
  if(shared){
    const [,i,type,age,q,gender,health,vacc,ster]=shared.map(Number);
    if(age<=255&&q>=1&&q<=20){
      const listing=SyntheticProfiles.make(i,[type,age,q,gender,health]);
      listing.Vaccinated=vacc;listing.Sterilized=ster;
      profiles=profiles.filter(p=>p.index!==i);
      profiles.unshift(listing);nextId=Math.max(nextId,i+1);
    }
  }
  newPortfolio();
  if(shared)document.getElementById('pet-'+Number(shared[1]))?.scrollIntoView();
})();
