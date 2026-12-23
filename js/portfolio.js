'use strict';
const Portfolio = (() => {
  const sum = values => values.reduce((a,b) => a+b,0);
  function cents(value) {
    if (!/^\d{1,8}(\.\d{1,2})?$/.test(String(value))) throw new RangeError('Enter MYR with up to two decimal places.');
    const [whole, frac=''] = String(value).split('.');
    return Number(whole)*100+Number(frac.padEnd(2,'0'));
  }
  function withMoney(record) {
    for (const [key, value] of Object.entries(record)) {
      if (key.endsWith('_sen')) record[key.replace(/_sen$/, '_myr')] = value / 100;
    }
    return record;
  }
  function remainingCap(profile, rate, existing = 0) {
    const cap = profile.Quantity * 30 * rate;
    if (!Number.isSafeInteger(existing) || existing < 0) throw new RangeError('Invalid existing pledge');
    if (!Number.isSafeInteger(rate)||rate<0||rate>9999999||!Number.isInteger(profile.Quantity)||profile.Quantity<1||profile.Quantity>20) throw new RangeError('Invalid listing cap');
    return profile.settled ? 0 : Math.max(0, cap - existing);
  }
  function expected(probabilities) {
    return sum(probabilities.map((p,i)=>p*[0,4,19,30,30][i]));
  }
  function budget(profiles, rate, {region, confirmed, upper}, config) {
    if (!profiles.length || profiles.length>50 || !Number.isSafeInteger(rate) || rate<0 || rate>9999999 ||
        profiles.some(p=>!Number.isInteger(p.Quantity)||p.Quantity<1||p.Quantity>20||
          !Number.isFinite(p.expected_days)||p.expected_days<0||p.expected_days>30+1e-12)) {
      throw new RangeError('Invalid portfolio');
    }
    const K=profiles.length, animals=sum(profiles.map(p=>p.Quantity)), full=30*animals;
    const tier=Object.hasOwn(config.tiers,K) ? config.tiers[K] : null;
    const reason=upper?'upper_scenario':region!==config.region?'outside_malaysia':
      !tier?.enabled?'unvalidated_profile_count':!confirmed?'manual_confirmation_required':'active';
    const a=reason==='active'?tier.a:null;
    const predicted=sum(profiles.map(p=>p.Quantity*p.expected_days));
    const reference=a===null?full:Math.min(full,a*predicted);
    const flexible=full-reference;
    const fullSen=full*rate, referenceSen=Math.round(reference*rate);
    return Object.freeze(withMoney({
      region, profile_count:K, animal_count:animals, daily_cost_sen:rate,
      requires_manual_confirmation:true, confirmed:Boolean(confirmed), upper:Boolean(upper),
      status:a===null?'full_30_only':'reference_active', lock_reason:reason,
      multiplier:a===null?null:a.toFixed(3), full_days:full, reference_days:reference,
      flexible_days:flexible, full_sen:fullSen, reference_sen:referenceSen,
      flexible_sen:fullSen-referenceSen
    }));
  }
  // Pledges apply to an entire profile and settle on its final adoption day.
  function settle(plan, profile, days, pledged, policy, target=null, targetExisting=0, sourceExisting=0) {
    const q=profile.Quantity, rate=plan.daily_cost_sen, cap=q*30*rate;
    if (profile.settled || sourceExisting>cap || !Number.isInteger(q)||q<1||q>20||!Number.isInteger(days)||days<0||days>30||
        !Number.isSafeInteger(pledged)||pledged<0||pledged>remainingCap(profile,rate,sourceExisting)||
        !['refund','roll'].includes(policy)) throw new RangeError('Invalid sandbox transaction');
    const elapsed=q*days, remaining=q*(30-days);
    const priorCare=Math.min(sourceExisting,elapsed*rate);
    const priorRefund=sourceExisting-priorCare;
    const care=Math.min(pledged,Math.max(0,elapsed*rate-sourceExisting));
    const unused=pledged-care;
    const targetFullCap=target && !target.settled && target.id!==profile.id?target.Quantity*30*rate:0;
    const targetCap=targetFullCap?remainingCap(target,rate,targetExisting):0;
    const transfer=policy==='roll'?Math.min(unused,targetCap):0;
    const refund=unused-transfer;
    let balance=sourceExisting+pledged;
    const events=[];
    if(sourceExisting) events.push(withMoney({action:'Prior funds',day:0,amount_sen:sourceExisting,balance_sen:sourceExisting}));
    events.push(withMoney({action:'Pledge',day:0,amount_sen:pledged,balance_sen:balance}));
    if(sourceExisting) {
      balance-=priorCare;
      events.push(withMoney({action:'Prior care',day:days,amount_sen:priorCare,balance_sen:balance}));
      balance-=priorRefund;
      events.push(withMoney({action:'Prior refund',day:days,amount_sen:priorRefund,balance_sen:balance}));
    }
    for(const [action,amount] of [['Care',care],['Transfer',transfer],['Refund',refund]]) {
      balance-=amount;
      events.push(withMoney({action,day:days,amount_sen:amount,balance_sen:balance}));
    }
    if(balance!==0) throw new Error('Ledger reconciliation');
    return withMoney({sandbox:true, portfolio:plan, profile:profile.id, quantity:q, completion_day:days,
      group_full_days:q*30, used_animal_days:elapsed, remaining_animal_days:remaining,
      group_cap_sen:cap, actual_care_sen:elapsed*rate,
      pledged_sen:pledged, care_sen:care, unused_sen:unused, transfer_sen:transfer,
      refund_sen:refund, balance_sen:balance, policy, transfer_target:transfer?target.id:null,
      source_existing_sen:sourceExisting, source_after_sen:priorCare+care,
      prior_care_sen:priorCare, prior_refund_sen:priorRefund, unfunded_care_sen:elapsed*rate-priorCare-care,
      target_full_cap_sen:targetFullCap, target_existing_sen:targetFullCap?targetExisting:0,
      target_after_sen:targetFullCap?targetExisting+transfer:0, transfer_cap_sen:targetCap, events});
  }
  function csv(record) {
    const flat={...record.portfolio,...record};delete flat.portfolio;delete flat.events;
    const fields=Object.keys(flat);
    const encode=v=>'"'+String(v??'').replaceAll('"','""')+'"';
    return [fields.map(encode).join(','),fields.map(k=>encode(k.endsWith('_myr')?flat[k].toFixed(2):flat[k])).join(',')].join('\n')+'\n';
  }
  return {cents,expected,budget,remainingCap,settle,csv};
})();
if(typeof module!=='undefined') module.exports=Portfolio;
