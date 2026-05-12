import React, { useState, useMemo } from "react";
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, ComposedChart, Legend, Area, AreaChart, ReferenceLine } from "recharts";

// ============ 商品マスタ (元Excelから抽出) ============
// 年間コース仕様: 初回3袋(うち1袋無料、価格は2袋分のD9)、2回目以降3袋(D10)、3ヶ月毎配送
// 通常コース: 初回1袋、1ヶ月後に2回目(2袋セット)、以降2ヶ月毎
// 配送費: mail_shipping(メール便/宅配便) + picking_cost(ピッキング) で構成
//   - 通常品はメール便158円(ピッキング81円, 計239円)
//   - 大型品(和痛散・辛夷清肺湯・半夏瀉心湯)は宅配便500円(ピッキング81円, 計581円)
const PRODUCT_PRESETS = {
  潤勝散: { price_normal:12980, price_first:2980, price_2nd:25960, price_per_bag:12980, price_annual_first:24662, price_annual_2nd:36993, cost_1bag:743.5, cost_2bag:1487, cost_annual_first:1487, cost_annual_2nd:2230.5, mail_shipping:158, picking_cost:81, shipping_method:"メール便", payment_fee_rate:0.05, r_2:0.40, r_3:0.31, r_4:0.55, r_5:0.60, r_6:0.70, r_7plus:0.75, ar_2:0.72, ar_3:0.65, ar_4:0.70, ar_5:0.75, ar_6:0.75, ar_7plus:0.75, chatbot_unit:100, packaging_unit_costs:{1:59,2:57,3:55,default:20}, annual_uplift:0.15, return_rate:0.104 },
  威徳:   { price_normal:14980, price_first:1980, price_2nd:25960, price_per_bag:12980, price_annual_first:24462, price_annual_2nd:36693, cost_1bag:2487,  cost_2bag:4974, cost_annual_first:4974, cost_annual_2nd:7461, mail_shipping:158, picking_cost:81, shipping_method:"メール便", payment_fee_rate:0.05, r_2:0.40, r_3:0.32, r_4:0.55, r_5:0.65, r_6:0.65, r_7plus:0.70, ar_2:0.74, ar_3:0.70, ar_4:0.70, ar_5:0.70, ar_6:0.70, ar_7plus:0.70, chatbot_unit:100, packaging_unit_costs:{1:59,2:57,3:55,default:20}, annual_uplift:0.15, return_rate:0.140 },
  六味丸: { price_normal:14980, price_first:1980, price_2nd:25960, price_per_bag:12980, price_annual_first:24462, price_annual_2nd:36693, cost_1bag:1802,  cost_2bag:3604, cost_annual_first:3604, cost_annual_2nd:5406, mail_shipping:158, picking_cost:81, shipping_method:"メール便", payment_fee_rate:0.05, r_2:0.437,r_3:0.321,r_4:0.49, r_5:0.517,r_6:0.65, r_7plus:0.70, ar_2:0.709,ar_3:0.661,ar_4:0.793,ar_5:0.465,ar_6:0.65, ar_7plus:0.70, chatbot_unit:100, packaging_unit_costs:{1:59,2:57,3:55,default:20}, annual_uplift:0.15, return_rate:0.112 },
  真澄:   { price_normal:9980,  price_first:1980, price_2nd:15960, price_per_bag:7980,  price_annual_first:14962, price_annual_2nd:22443, cost_1bag:965.5, cost_2bag:2896.5, cost_annual_first:1931, cost_annual_2nd:2896.5, mail_shipping:158, picking_cost:81, shipping_method:"メール便", payment_fee_rate:0.05, r_2:0.472,r_3:0.35, r_4:0.60, r_5:0.65, r_6:0.70, r_7plus:0.70, ar_2:0.75, ar_3:0.70, ar_4:0.75, ar_5:0.75, ar_6:0.75, ar_7plus:0.75, chatbot_unit:100, packaging_unit_costs:{1:59,2:57,3:55,default:20}, annual_uplift:0.15, return_rate:0.079 },
  澄明錠: { price_normal:12980, price_first:1980, price_2nd:19960, price_per_bag:9980,  price_annual_first:18662, price_annual_2nd:27993, cost_1bag:1233,  cost_2bag:2466, cost_annual_first:2466, cost_annual_2nd:3699, mail_shipping:158, picking_cost:81, shipping_method:"メール便", payment_fee_rate:0.05, r_2:0.43, r_3:0.33, r_4:0.55, r_5:0.65, r_6:0.70, r_7plus:0.70, ar_2:0.70, ar_3:0.70, ar_4:0.70, ar_5:0.70, ar_6:0.70, ar_7plus:0.70, chatbot_unit:100, packaging_unit_costs:{1:59,2:57,3:55,default:20}, annual_uplift:0.15, return_rate:0.192 },
  養蜂錠: { price_normal:12980, price_first:1980, price_2nd:19960, price_per_bag:9980,  price_annual_first:18662, price_annual_2nd:27993, cost_1bag:1637,  cost_2bag:3274, cost_annual_first:3274, cost_annual_2nd:4911, mail_shipping:158, picking_cost:81, shipping_method:"メール便", payment_fee_rate:0.05, r_2:0.40, r_3:0.30, r_4:0.55, r_5:0.60, r_6:0.70, r_7plus:0.70, ar_2:0.73, ar_3:0.71, ar_4:0.70, ar_5:0.75, ar_6:0.75, ar_7plus:0.75, chatbot_unit:100, packaging_unit_costs:{1:59,2:57,3:55,default:20}, annual_uplift:0.15, return_rate:0.063 },
  抑痛錠: { price_normal:12980, price_first:2980, price_2nd:19960, price_per_bag:9980,  price_annual_first:18662, price_annual_2nd:27993, cost_1bag:1145,  cost_2bag:2290, cost_annual_first:2290, cost_annual_2nd:3435, mail_shipping:158, picking_cost:81, shipping_method:"メール便", payment_fee_rate:0.05, r_2:0.44, r_3:0.324,r_4:0.563,r_5:0.61, r_6:0.70, r_7plus:0.70, ar_2:0.735,ar_3:0.65, ar_4:0.76, ar_5:0.75, ar_6:0.75, ar_7plus:0.75, chatbot_unit:100, packaging_unit_costs:{1:59,2:57,3:55,default:20}, annual_uplift:0.15, return_rate:0.137 },
  麻杏甘石湯: { price_normal:12980, price_first:1980, price_2nd:19960, price_per_bag:9980, price_annual_first:18662, price_annual_2nd:27993, cost_1bag:1219, cost_2bag:2438, cost_annual_first:2438, cost_annual_2nd:3657, mail_shipping:158, picking_cost:81, shipping_method:"メール便", payment_fee_rate:0.05, r_2:0.43, r_3:0.33, r_4:0.60, r_5:0.65, r_6:0.70, r_7plus:0.70, ar_2:0.70, ar_3:0.65, ar_4:0.65, ar_5:0.70, ar_6:0.70, ar_7plus:0.70, chatbot_unit:100, packaging_unit_costs:{1:59,2:57,3:55,default:20}, annual_uplift:0.15, return_rate:0.10 },
  和痛散: { price_normal:12980, price_first:1980, price_2nd:19960, price_per_bag:9980,  price_annual_first:18662, price_annual_2nd:27993, cost_1bag:1260,  cost_2bag:2520, cost_annual_first:2520, cost_annual_2nd:3780, mail_shipping:500, picking_cost:81, shipping_method:"宅配便", payment_fee_rate:0.05, r_2:0.43, r_3:0.32, r_4:0.55, r_5:0.65, r_6:0.65, r_7plus:0.70, ar_2:0.72, ar_3:0.68, ar_4:0.70, ar_5:0.70, ar_6:0.75, ar_7plus:0.75, chatbot_unit:100, packaging_unit_costs:{1:59,2:57,3:55,default:20}, annual_uplift:0.15, return_rate:0.0 },
  辛夷清肺湯: { price_normal:12980, price_first:2980, price_2nd:19960, price_per_bag:9980, price_annual_first:18662, price_annual_2nd:27993, cost_1bag:1200, cost_2bag:2400, cost_annual_first:2400, cost_annual_2nd:3600, mail_shipping:500, picking_cost:81, shipping_method:"宅配便", payment_fee_rate:0.05, r_2:0.45, r_3:0.35, r_4:0.55, r_5:0.65, r_6:0.65, r_7plus:0.70, ar_2:0.75, ar_3:0.65, ar_4:0.65, ar_5:0.75, ar_6:0.75, ar_7plus:0.75, chatbot_unit:100, packaging_unit_costs:{1:59,2:57,3:55,default:20}, annual_uplift:0.15, return_rate:0.10 },
  半夏瀉心湯: { price_normal:12980, price_first:2980, price_2nd:19960, price_per_bag:9980, price_annual_first:18662, price_annual_2nd:27993, cost_1bag:1200, cost_2bag:2400, cost_annual_first:2400, cost_annual_2nd:3600, mail_shipping:500, picking_cost:81, shipping_method:"宅配便", payment_fee_rate:0.05, r_2:0.45, r_3:0.35, r_4:0.55, r_5:0.65, r_6:0.65, r_7plus:0.70, ar_2:0.75, ar_3:0.65, ar_4:0.65, ar_5:0.75, ar_6:0.75, ar_7plus:0.75, chatbot_unit:100, packaging_unit_costs:{1:59,2:57,3:55,default:20}, annual_uplift:0.15, return_rate:0.10 },
  活源草: { price_normal:12980, price_first:1980, price_2nd:17960, price_per_bag:8980,  price_annual_first:16662, price_annual_2nd:24993, cost_1bag:850,   cost_2bag:1700, cost_annual_first:1700, cost_annual_2nd:2550, mail_shipping:158, picking_cost:81, shipping_method:"メール便", payment_fee_rate:0.05, r_2:0.45, r_3:0.32, r_4:0.55, r_5:0.60, r_6:0.65, r_7plus:0.70, ar_2:0.70, ar_3:0.70, ar_4:0.70, ar_5:0.75, ar_6:0.75, ar_7plus:0.75, chatbot_unit:100, packaging_unit_costs:{1:59,2:57,3:55,default:20}, annual_uplift:0.15, return_rate:0.10 },
  当帰芍薬散: { price_normal:8980, price_first:1980, price_2nd:13960, price_per_bag:6980, price_annual_first:13062, price_annual_2nd:19593, cost_1bag:1650, cost_2bag:3300, cost_annual_first:3300, cost_annual_2nd:4950, mail_shipping:158, picking_cost:81, shipping_method:"メール便", payment_fee_rate:0.05, r_2:0.64, r_3:0.35, r_4:0.60, r_5:0.70, r_6:0.70, r_7plus:0.70, ar_2:0.84, ar_3:0.70, ar_4:0.70, ar_5:0.80, ar_6:0.80, ar_7plus:0.80, chatbot_unit:100, packaging_unit_costs:{1:59,2:57,3:55,default:20}, annual_uplift:0.15, return_rate:0.10 },
};

const MONTHS = 36; // 36ヶ月シミュレーション
const MAX_COHORT = 24; // 最大24回目まで追跡

// ============ シミュレーションエンジン (年間コース + 配送間隔反映版) ============
// 配送間隔:
//   通常コース: 初回1袋 → 1ヶ月後に2回目(2袋) → 以降2ヶ月毎に2袋
//   年間コース: 初回3袋(1袋無料、価格は2袋分) → 3ヶ月後に2回目(3袋) → 以降3ヶ月毎に3袋
function simulate(params, newAcquisitions, cpoArray, actuals = {}) {
  const {
    price_first, price_2nd, price_annual_first, price_annual_2nd,
    cost_1bag, cost_2bag, cost_annual_first, cost_annual_2nd,
    mail_shipping, picking_cost, payment_fee_rate,
    r_2, r_3, r_4, r_5, r_6, r_7plus,
    ar_2, ar_3, ar_4, ar_5, ar_6, ar_7plus,
    return_rate, fixed_cost_monthly, packaging_cost,
    annual_uplift,
  } = params;
  const shipping = (mail_shipping || 0) + (picking_cost || 0);

  const rate = (k) => {
    if (k === 2) return r_2;
    if (k === 3) return r_3;
    if (k === 4) return r_4;
    if (k === 5) return r_5;
    if (k === 6) return r_6;
    if (k >= 7 && k <= 12) return r_6;
    return r_7plus;
  };
  const arate = (k) => {
    if (k === 2) return ar_2;
    if (k === 3) return ar_3;
    if (k === 4) return ar_4;
    if (k === 5) return ar_5;
    if (k === 6) return ar_6;
    if (k >= 7 && k <= 12) return ar_6;
    return ar_7plus;
  };

  const lagN = (k) => k === 2 ? 1 : 2;
  const lagA = (k) => 3;

  const cohortN = Array.from({ length: MONTHS }, () => Array(MAX_COHORT + 1).fill(0));
  const cohortA = Array.from({ length: MONTHS }, () => Array(MAX_COHORT + 1).fill(0));

  // 新規(=1回目)を年間/通常に振り分け (実績があれば実績優先)
  for (let t = 0; t < MONTHS; t++) {
    const a = actuals[t] || {};
    const totalNew = (a.newCount != null) ? a.newCount : (newAcquisitions[t] || 0);
    const annualNew = Math.floor(totalNew * (annual_uplift || 0));
    const normalNew = totalNew - annualNew;
    cohortN[t][1] = normalNew;
    cohortA[t][1] = annualNew;
  }

  // k>=2 を時系列で展開
  // ただし、actuals[t].cohortN[k] / cohortA[k] に値がある場合はそれを優先
  for (let t = 0; t < MONTHS; t++) {
    const a = actuals[t] || {};
    const aCohortN = a.cohortN || {};
    const aCohortA = a.cohortA || {};
    for (let k = 2; k <= MAX_COHORT; k++) {
      // 通常コース k回目
      if (aCohortN[k] != null) {
        cohortN[t][k] = aCohortN[k];
      } else {
        const tN = t - lagN(k);
        if (tN >= 0) cohortN[t][k] = Math.floor(cohortN[tN][k-1] * rate(k));
      }
      // 年間コース k回目
      if (aCohortA[k] != null) {
        cohortA[t][k] = aCohortA[k];
      } else {
        const tA = t - lagA(k);
        if (tA >= 0) cohortA[t][k] = Math.floor(cohortA[tA][k-1] * arate(k));
      }
    }
  }

  const results = [];
  for (let t = 0; t < MONTHS; t++) {
    const a = actuals[t] || {};
    const isActual = a.isActual === true;

    const newN = cohortN[t][1];
    const newA = cohortA[t][1];
    const newCount = newN + newA;

    // リピート件数: cohortN/cohortAから合算 (k>=2)
    // 各k回目別の実績はsimulate冒頭で既に反映済み
    let repeatN = 0, repeatA = 0;
    for (let k = 2; k <= MAX_COHORT; k++) {
      repeatN += cohortN[t][k];
      repeatA += cohortA[t][k];
    }
    const repeatCount = repeatN + repeatA;
    const totalCount = newCount + repeatCount;

    // 売上(税抜・返品前)
    const revenueNewN = newN * (price_first / 1.1);
    const revenueNewA = newA * (price_annual_first / 1.1);
    const revenueRepN = repeatN * (price_2nd / 1.1);
    const revenueRepA = repeatA * (price_annual_2nd / 1.1);
    const revenueTotalCalc = revenueNewN + revenueNewA + revenueRepN + revenueRepA;
    const revenueAfterReturnCalc = revenueTotalCalc * (1 - (return_rate || 0));
    // 実売上があれば実績を使用
    const revenueAfterReturn = (a.revenue != null) ? a.revenue : revenueAfterReturnCalc;

    // 原価
    const costNewN = newN * cost_1bag;
    const costNewA = newA * cost_annual_first;
    const costRepN = repeatN * cost_2bag;
    const costRepA = repeatA * cost_annual_2nd;
    const costTotal = costNewN + costNewA + costRepN + costRepA;

    const grossProfit = revenueAfterReturn - costTotal;

    // CPO: 実績優先
    const usedCpo = (a.cpo != null) ? a.cpo : (cpoArray[t] || 0);
    const adCost = newCount * usedCpo;
    const mailCost = totalCount * (mail_shipping || 0);
    const pickCost = totalCount * (picking_cost || 0);
    const shippingCost = mailCost + pickCost;
    
    // 同梱物: k回目別の単価で計算 (Excelの実態に合わせる)
    // 1回目=59円, 2回目=57円, 3回目=55円, 4回目以降=20円 (デフォルト)
    // params.packaging_unit_costs に上書きできる
    const pkgUnits = params.packaging_unit_costs || { 1:59, 2:57, 3:55, default:20 };
    const pkgUnitFor = (k) => pkgUnits[k] != null ? pkgUnits[k] : (pkgUnits.default || 20);
    let packagingCostTotal = 0;
    for (let k = 1; k <= MAX_COHORT; k++) {
      packagingCostTotal += (cohortN[t][k] + cohortA[t][k]) * pkgUnitFor(k);
    }
    
    // Chatbotアップセル費 = 新規 × Chatbot単価(デフォルト100円)
    const chatbotUnit = params.chatbot_unit || 0;
    const chatbotCost = newCount * chatbotUnit;
    
    const paymentFee = revenueAfterReturn * payment_fee_rate;
    // 固定費: 月別実績入力があればそれを優先、なければデフォルト
    const fixed = (a.fixedCost != null) ? a.fixedCost : (fixed_cost_monthly || 0);
    const expenses = adCost + shippingCost + packagingCostTotal + chatbotCost + paymentFee + fixed;
    const operatingProfit = grossProfit - expenses;

    results.push({
      month: t + 1,
      isActual,
      hasActualNew: a.newCount != null,
      hasActualCpo: a.cpo != null,
      hasActualRepeat: !!(a.cohortN && Object.keys(a.cohortN).length > 0) || !!(a.cohortA && Object.keys(a.cohortA).length > 0),
      hasActualRevenue: a.revenue != null,
      label: `${Math.floor(t/12)+1}年目${(t%12)+1}月`,
      newCount, newN, newA,
      repeatCount, repeatN, repeatA,
      totalCount,
      usedCpo,
      revenue: Math.round(revenueAfterReturn),
      revenueCalculated: Math.round(revenueAfterReturnCalc),
      revenueNormal: Math.round((revenueNewN + revenueRepN) * (1-(return_rate||0))),
      revenueAnnual: Math.round((revenueNewA + revenueRepA) * (1-(return_rate||0))),
      cost: Math.round(costTotal),
      grossProfit: Math.round(grossProfit),
      adCost: Math.round(adCost),
      mailCost: Math.round(mailCost),
      pickCost: Math.round(pickCost),
      shippingCost: Math.round(shippingCost),
      packagingCost: Math.round(packagingCostTotal),
      chatbotCost: Math.round(chatbotCost),
      paymentFee: Math.round(paymentFee),
      fixedCost: Math.round(fixed),
      expenses: Math.round(expenses),
      operatingProfit: Math.round(operatingProfit),
      cumProfit: 0,
    });
  }

  let cum = 0;
  results.forEach(r => { cum += r.operatingProfit; r.cumProfit = cum; });

  return { results, cohortN, cohortA };
}

// ============ LTV計算 (1人の新規顧客が経過月数までに生む粗利) ============
// horizonMonths: 何ヶ月先までの累計を見るか (12=1年, 24=2年, 36=3年)
function calcLTV(params, horizonMonths) {
  const {
    price_first, price_2nd, price_annual_first, price_annual_2nd,
    cost_1bag, cost_2bag, cost_annual_first, cost_annual_2nd,
    mail_shipping, picking_cost, payment_fee_rate, return_rate,
    r_2, r_3, r_4, r_5, r_6, r_7plus,
    ar_2, ar_3, ar_4, ar_5, ar_6, ar_7plus,
    annual_uplift,
  } = params;
  const shipping = (mail_shipping || 0) + (picking_cost || 0);

  const rate = (k) => k===2?r_2:k===3?r_3:k===4?r_4:k===5?r_5:(k>=6&&k<=12)?r_6:r_7plus;
  const arate = (k) => k===2?ar_2:k===3?ar_3:k===4?ar_4:k===5?ar_5:(k>=6&&k<=12)?ar_6:ar_7plus;
  const lagN = (k) => k === 2 ? 1 : 2;
  const lagA = (k) => 3;

  // 1人新規が経過月tに、k回目購入をしている確率
  // 月0=初回購入時点
  const probN = Array(horizonMonths + 1).fill(null).map(() => Array(50).fill(0));
  const probA = Array(horizonMonths + 1).fill(null).map(() => Array(50).fill(0));
  probN[0][1] = 1;
  probA[0][1] = 1;
  for (let t = 1; t <= horizonMonths; t++) {
    for (let k = 2; k < 50; k++) {
      const tN = t - lagN(k);
      if (tN >= 0 && probN[tN][k-1] > 0) probN[t][k] = probN[tN][k-1] * rate(k);
      const tA = t - lagA(k);
      if (tA >= 0 && probA[tA][k-1] > 0) probA[t][k] = probA[tA][k-1] * arate(k);
    }
  }

  // 1人通常コース新規のhorizon月内累計
  // ※ ExcelのLTV定義は「売上(税抜)」ベース、返品率は除外
  //   AC4式 = (新規売上 + リピート売上)/100 = 1人あたり累計売上
  let revenueN = 0, grossN = 0;
  let revenueA = 0, grossA = 0;
  for (let t = 0; t <= horizonMonths; t++) {
    for (let k = 1; k < 50; k++) {
      // 通常コース
      const pN = probN[t][k];
      if (pN > 0) {
        const isFirst = k === 1;
        const price = isFirst ? price_first / 1.1 : price_2nd / 1.1;
        const cost = isFirst ? cost_1bag : cost_2bag;
        const rev = pN * price; // ExcelのLTVは返品率除外
        const ship = pN * shipping;
        const pay = rev * payment_fee_rate;
        revenueN += rev;
        grossN += rev - pN * cost - ship - pay;
      }
      // 年間コース
      const pA = probA[t][k];
      if (pA > 0) {
        const isFirst = k === 1;
        const price = isFirst ? price_annual_first / 1.1 : price_annual_2nd / 1.1;
        const cost = isFirst ? cost_annual_first : cost_annual_2nd;
        const rev = pA * price;
        const ship = pA * shipping;
        const pay = rev * payment_fee_rate;
        revenueA += rev;
        grossA += rev - pA * cost - ship - pay;
      }
    }
  }

  // ExcelのLTV定義 = 売上(税抜)ベース・返品なし
  //   通常×(1-annual_uplift) + 年間×annual_uplift で加重平均
  //   ただし、Excelの計算は「100人スタートで通常85人+年間15人」を直接計算しているので、
  //   購入確率にそのまま掛けたものが「1人あたりLTV」になる
  const ltvSalesNormal = revenueN;
  const ltvSalesAnnual = revenueA;
  const ltvSalesBlended = ltvSalesNormal * (1 - annual_uplift) + ltvSalesAnnual * annual_uplift;

  // 粗利ベースLTV (売上 - 原価 - 配送 - 決済手数)
  const ltvGrossNormal = grossN;
  const ltvGrossAnnual = grossA;
  const ltvGrossBlended = ltvGrossNormal * (1 - annual_uplift) + ltvGrossAnnual * annual_uplift;

  // 1人あたり購入回数
  const purchaseCountN = probN.reduce((a, row) => a + row.reduce((s,v)=>s+v, 0), 0);
  const purchaseCountA = probA.reduce((a, row) => a + row.reduce((s,v)=>s+v, 0), 0);

  return {
    // 売上LTV(Excelの定義)
    revenueNormal: revenueN,
    revenueAnnual: revenueA,
    ltvSalesNormal, ltvSalesAnnual, ltvSalesBlended,
    // 粗利LTV (副指標)
    grossNormal: ltvGrossNormal,
    grossAnnual: ltvGrossAnnual,
    ltvGrossBlended,
    // 後方互換: ltvBlended は粗利ベース
    ltvBlended: ltvGrossBlended,
    purchaseCountN,
    purchaseCountA,
    purchaseCountBlended: purchaseCountN * (1-annual_uplift) + purchaseCountA * annual_uplift,
    probN, probA,
  };
}

// ============ ユーティリティ ============
const fmt = (n) => n == null ? "—" : Math.round(n).toLocaleString("ja-JP");
// 日本式: 1億以上は「X.XX億」、1万以上は「X,XXX万」(整数の万単位)、1万未満は「X,XXX」
const fmtJp = (n) => {
  if (n == null) return "—";
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 100_000_000) return sign + (abs/100_000_000).toFixed(2) + "億";
  if (abs >= 10_000) return sign + Math.round(abs/10_000).toLocaleString("ja-JP") + "万";
  return sign + Math.round(abs).toLocaleString("ja-JP");
};
// 詳細表示用 (兆/億/万 + 端数も保持): 12,345,678 → "1,234万5,678"
const fmtJpDetail = (n) => {
  if (n == null) return "—";
  const abs = Math.abs(n);
  const sign = n < 0 ? "-" : "";
  if (abs >= 100_000_000) {
    const oku = Math.floor(abs/100_000_000);
    const rest = Math.floor((abs % 100_000_000) / 10_000);
    return sign + oku + "億" + (rest>0 ? rest.toLocaleString("ja-JP") + "万" : "");
  }
  if (abs >= 10_000) {
    const man = Math.floor(abs/10_000);
    const rest = Math.round(abs % 10_000);
    return sign + man.toLocaleString("ja-JP") + "万" + (rest>0 ? rest.toLocaleString("ja-JP").padStart(4,"0") : "");
  }
  return sign + Math.round(abs).toLocaleString("ja-JP");
};
const fmtM = fmtJp; // 旧API互換
const fmtPct = (n) => (n*100).toFixed(1) + "%";

// ============ メインコンポーネント ============
export default function ProductSimulator() {
  const [productKey, setProductKey] = useState("潤勝散");
  const [params, setParams] = useState(PRODUCT_PRESETS["潤勝散"]);
  const [newPerMonth, setNewPerMonth] = useState(100);
  const [cpo, setCpo] = useState(11000);
  const [fixedCost, setFixedCost] = useState(0);
  const [packagingCost, setPackagingCost] = useState(85);
  const [showCohort, setShowCohort] = useState(false);
  const [viewMode, setViewMode] = useState("monthly"); // monthly | cohort | retention | actuals
  const [startYear, setStartYear] = useState(2026);
  const [startMonth, setStartMonth] = useState(4); // 4月開始 (期初)

  // 実績データ: actuals[t] = { newCount, cpo, repeatCount, revenue } いずれもオプショナル
  // 値が入っているフィールドは実績として上書き、未入力(null/undefined)はシミュレーション値を使う
  const [actuals, setActuals] = useState({}); // { 0: {newCount:120, cpo:9500, cohortN:{2:50,3:30}, cohortA:{2:8}}, ... }
  const [actualsThruMonth, setActualsThruMonth] = useState(-1); // 何ヶ月目までを「実績期間」として扱うか (-1=実績なし)
  const [actualsSubTab, setActualsSubTab] = useState("basic"); // basic | normal | annual

  const updateActual = (t, field, value) => {
    setActuals(prev => {
      const next = { ...prev };
      if (!next[t]) next[t] = {};
      else next[t] = { ...next[t] };
      if (value === "" || value == null || isNaN(value)) {
        delete next[t][field];
      } else {
        next[t][field] = parseFloat(value);
      }
      return next;
    });
  };
  // k回目別件数の更新 (通常コース cohortN[k] / 年間コース cohortA[k])
  const updateCohort = (t, course, k, value) => {
    // course: "N" or "A"
    const key = course === "N" ? "cohortN" : "cohortA";
    setActuals(prev => {
      const next = { ...prev };
      if (!next[t]) next[t] = {};
      else next[t] = { ...next[t] };
      if (!next[t][key]) next[t][key] = {};
      else next[t][key] = { ...next[t][key] };
      if (value === "" || value == null || isNaN(value)) {
        delete next[t][key][k];
        if (Object.keys(next[t][key]).length === 0) delete next[t][key];
      } else {
        next[t][key][k] = parseFloat(value);
      }
      return next;
    });
  };
  const clearActualMonth = (t) => {
    setActuals(prev => {
      const next = { ...prev };
      delete next[t];
      return next;
    });
  };
  const clearAllActuals = () => {
    if (window.confirm("実績データをすべてクリアしますか?")) {
      setActuals({});
      setActualsThruMonth(-1);
    }
  };

  // t月目→年月ラベル変換
  const ymLabel = (t) => {
    const total = (startYear * 12 + (startMonth - 1)) + t;
    const y = Math.floor(total / 12);
    const m = (total % 12) + 1;
    return `${y}/${String(m).padStart(2,"0")}`;
  };
  const ymShort = (t) => {
    const total = (startYear * 12 + (startMonth - 1)) + t;
    const y = Math.floor(total / 12);
    const m = (total % 12) + 1;
    return `${String(y).slice(2)}/${String(m).padStart(2,"0")}`;
  };

  const handleProductChange = (key) => {
    setProductKey(key);
    setParams(PRODUCT_PRESETS[key]);
  };

  const updateParam = (k, v) => setParams(p => ({ ...p, [k]: parseFloat(v) || 0 }));

  // 新規件数配列・CPO配列(全月共通のデフォルト値)
  // 月別に変更したい場合は actuals に入れる
  const newArr = useMemo(() => Array(MONTHS).fill(Math.round(newPerMonth)), [newPerMonth]);
  const cpoArr = useMemo(() => Array(MONTHS).fill(cpo), [cpo]);

  const { results, cohortN, cohortA } = useMemo(
    () => simulate({ ...params, fixed_cost_monthly: fixedCost, packaging_cost: packagingCost }, newArr, cpoArr, actuals),
    [params, newArr, cpoArr, fixedCost, packagingCost, actuals]
  );

  // LTV計算 (1年/2年/3年の各ホライゾン)
  const [ltvHorizon, setLtvHorizon] = useState(24); // 6 | 12 | 18 | 24 | 36
  const [ltvMode, setLtvMode] = useState("sales"); // sales | gross  (Excelのデフォルトは売上ベース)
  const ltv6 = useMemo(() => calcLTV(params, 6), [params]);
  const ltv12 = useMemo(() => calcLTV(params, 12), [params]);
  const ltv18 = useMemo(() => calcLTV(params, 18), [params]);
  const ltv24 = useMemo(() => calcLTV(params, 24), [params]);
  const ltv36 = useMemo(() => calcLTV(params, 36), [params]);
  const ltvHorizons = [
    {h:6,  d:ltv6,  l:"6ヶ月LTV"},
    {h:12, d:ltv12, l:"1年LTV"},
    {h:18, d:ltv18, l:"1.5年LTV"},
    {h:24, d:ltv24, l:"2年LTV"},
    {h:36, d:ltv36, l:"3年LTV"},
  ];
  const ltvCurrent = ltvHorizons.find(x => x.h === ltvHorizon)?.d || ltv24;

  // 残存トラッキング (月次ベース、1人新規スタート時、通常/年間別)
  // 通常コース: 1ヶ月後に2回目、以降2ヶ月毎
  // 年間コース: 3ヶ月毎
  const monthlyRetention = useMemo(() => {
    // probN[t][k]: 経過t月時点でk回目を購入する確率(月次の発送イベント時のみ非ゼロ)
    // ただし、残存=その月以降に購入する可能性がある状態の確率(まだ離脱していない)
    // ここでは"これまでにk回目を購入済み"の確率を、累計購入確率として表現
    const horizon = 36;
    const { r_2, r_3, r_4, r_5, r_6, r_7plus, ar_2, ar_3, ar_4, ar_5, ar_6, ar_7plus } = params;
    const rate = (k) => k===2?r_2:k===3?r_3:k===4?r_4:k===5?r_5:(k>=6&&k<=12)?r_6:r_7plus;
    const arate = (k) => k===2?ar_2:k===3?ar_3:k===4?ar_4:k===5?ar_5:(k>=6&&k<=12)?ar_6:ar_7plus;
    const lagN = (k) => k===2?1:2;
    const lagA = (k) => 3;

    const probN = Array(horizon+1).fill(null).map(()=>Array(50).fill(0));
    const probA = Array(horizon+1).fill(null).map(()=>Array(50).fill(0));
    probN[0][1] = 1;
    probA[0][1] = 1;
    for (let t = 1; t <= horizon; t++) {
      for (let k = 2; k < 50; k++) {
        const tN = t - lagN(k);
        if (tN >= 0 && probN[tN][k-1] > 0) probN[t][k] = probN[tN][k-1] * rate(k);
        const tA = t - lagA(k);
        if (tA >= 0 && probA[tA][k-1] > 0) probA[t][k] = probA[tA][k-1] * arate(k);
      }
    }

    // 累計: 経過t月までに最高k回目を購入している確率 = max k such that probN[<=t][k] > 0
    // 残存率(その月時点で「いずれk+1回目が来る可能性がある」状態)= 最後に購入したk回目の到達確率
    // ここでは「経過t月時点での累計到達回数の期待値」を残存指標として表現するのが分かりやすい
    const data = [];
    for (let t = 0; t <= horizon; t++) {
      // 通常: t月までに到達した最大k回目の確率(=最後の到達回の確率)
      let maxKN = 0, lastProbN = 1;
      for (let k = 1; k < 50; k++) {
        // 累積確率: t以下の任意の月で k回目を購入する確率の最大
        let p = 0;
        for (let s = 0; s <= t; s++) if (probN[s][k] > p) p = probN[s][k];
        if (p > 0) { maxKN = k; lastProbN = p; }
      }
      let maxKA = 0, lastProbA = 1;
      for (let k = 1; k < 50; k++) {
        let p = 0;
        for (let s = 0; s <= t; s++) if (probA[s][k] > p) p = probA[s][k];
        if (p > 0) { maxKA = k; lastProbA = p; }
      }
      // 期待購入回数(1人あたり)
      const avgKN = probN.slice(0, t+1).reduce((a,row)=>a+row.reduce((s,v,i)=>i>0?s+v:s,0),0);
      const avgKA = probA.slice(0, t+1).reduce((a,row)=>a+row.reduce((s,v,i)=>i>0?s+v:s,0),0);
      // 累計売上・粗利(1人あたり)
      let revN=0, grossN=0, revA=0, grossA=0;
      for (let s = 0; s <= t; s++) {
        for (let k = 1; k < 50; k++) {
          if (probN[s][k] > 0) {
            const isFirst = k === 1;
            const price = (isFirst ? params.price_first : params.price_2nd) / 1.1;
            const cost = isFirst ? params.cost_1bag : params.cost_2bag;
            const r = probN[s][k] * price * (1 - params.return_rate);
            revN += r;
            grossN += r - probN[s][k]*cost - probN[s][k]*(params.mail_shipping + params.picking_cost) - r*params.payment_fee_rate;
          }
          if (probA[s][k] > 0) {
            const isFirst = k === 1;
            const price = (isFirst ? params.price_annual_first : params.price_annual_2nd) / 1.1;
            const cost = isFirst ? params.cost_annual_first : params.cost_annual_2nd;
            const r = probA[s][k] * price * (1 - params.return_rate);
            revA += r;
            grossA += r - probA[s][k]*cost - probA[s][k]*(params.mail_shipping + params.picking_cost) - r*params.payment_fee_rate;
          }
        }
      }
      data.push({
        t,
        survN: lastProbN, // 通常コースで最後に到達した回の残存率
        survA: lastProbA, // 年間コースで〃
        survN_pct: lastProbN * 100,
        survA_pct: lastProbA * 100,
        avgKN, avgKA,
        revN, grossN, revA, grossA,
        ltvN: grossN, ltvA: grossA,
        ltvBlended: grossN * (1 - params.annual_uplift) + grossA * params.annual_uplift,
      });
    }
    return data;
  }, [params]);

  // KPI集計
  const total = results.reduce((acc, r) => ({
    revenue: acc.revenue + r.revenue,
    cost: acc.cost + r.cost,
    grossProfit: acc.grossProfit + r.grossProfit,
    adCost: acc.adCost + r.adCost,
    operatingProfit: acc.operatingProfit + r.operatingProfit,
    newCount: acc.newCount + r.newCount,
  }), { revenue:0, cost:0, grossProfit:0, adCost:0, operatingProfit:0, newCount:0 });

  // 期別(年度別)集計: 開始月から12ヶ月単位
  const yearlySummary = useMemo(() => {
    const summaries = [];
    for (let y = 0; y < Math.ceil(MONTHS / 12); y++) {
      const startIdx = y * 12;
      const endIdx = Math.min(startIdx + 12, MONTHS);
      const slice = results.slice(startIdx, endIdx);
      if (slice.length === 0) continue;
      const sum = slice.reduce((acc, r) => ({
        revenue: acc.revenue + r.revenue,
        revenueNormal: acc.revenueNormal + r.revenueNormal,
        revenueAnnual: acc.revenueAnnual + r.revenueAnnual,
        cost: acc.cost + r.cost,
        grossProfit: acc.grossProfit + r.grossProfit,
        adCost: acc.adCost + r.adCost,
        mailCost: acc.mailCost + r.mailCost,
        pickCost: acc.pickCost + r.pickCost,
        shippingCost: acc.shippingCost + r.shippingCost,
        packagingCost: acc.packagingCost + r.packagingCost,
        paymentFee: acc.paymentFee + r.paymentFee,
        fixedCost: acc.fixedCost + r.fixedCost,
        operatingProfit: acc.operatingProfit + r.operatingProfit,
        newCount: acc.newCount + r.newCount,
        newN: acc.newN + r.newN,
        newA: acc.newA + r.newA,
        totalCount: acc.totalCount + r.totalCount,
      }), { revenue:0,revenueNormal:0,revenueAnnual:0,cost:0,grossProfit:0,adCost:0,mailCost:0,pickCost:0,shippingCost:0,packagingCost:0,paymentFee:0,fixedCost:0,operatingProfit:0,newCount:0,newN:0,newA:0,totalCount:0 });
      summaries.push({
        period: y + 1,
        startLabel: ymLabel(startIdx),
        endLabel: ymLabel(endIdx - 1),
        months: slice.length,
        ...sum,
        avgCpo: sum.newCount > 0 ? sum.adCost / sum.newCount : 0,
        grossMargin: sum.revenue > 0 ? sum.grossProfit / sum.revenue : 0,
        opMargin: sum.revenue > 0 ? sum.operatingProfit / sum.revenue : 0,
        adRatio: sum.revenue > 0 ? sum.adCost / sum.revenue : 0,
      });
    }
    return summaries;
  }, [results, startYear, startMonth]);

  // 損益分岐点(累計利益が0以上になる月)
  const breakEvenMonth = results.findIndex(r => r.cumProfit >= 0) + 1;

  // LTV (一人あたり売上)
  const ltv = total.newCount > 0 ? total.revenue / total.newCount : 0;
  const ltvMargin = total.newCount > 0 ? total.grossProfit / total.newCount : 0;

  return (
    <div style={{ minHeight:"100vh", background:"#0d1410", color:"#d4d8d3", fontFamily:'"JetBrains Mono", "SF Mono", Consolas, monospace', padding:"24px" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@300;400;500;600&family=Cormorant+Garamond:wght@400;500;600&display=swap');
        body { background: #0d1410; }
        .panel { border: 1px solid #2a3a30; background: rgba(20,28,22,0.5); }
        .panel-title { font-family: "Cormorant Garamond", serif; font-size: 11px; letter-spacing: 0.3em; text-transform: uppercase; color: #6b8970; padding: 8px 14px; border-bottom: 1px solid #2a3a30; }
        .num { font-variant-numeric: tabular-nums; font-family: "JetBrains Mono", monospace; letter-spacing: -0.01em; }
        input[type="range"]::-webkit-slider-thumb { -webkit-appearance: none; width: 12px; height: 12px; border-radius: 0; background: #c9b88a; cursor: pointer; }
        input[type="range"] { -webkit-appearance: none; height: 2px; background: #2a3a30; outline: none; }
        input[type="number"], select { background: rgba(0,0,0,0.4); border: 1px solid #2a3a30; color: #d4d8d3; padding: 4px 8px; font-family: "JetBrains Mono", monospace; font-size: 11px; width: 100%; font-variant-numeric: tabular-nums; }
        input[type="number"]:focus, select:focus { border-color: #c9b88a; outline: none; }
        button.tab { background: transparent; border: 1px solid #2a3a30; color: #6b8970; padding: 6px 14px; font-family: inherit; font-size: 10px; letter-spacing: 0.2em; text-transform: uppercase; cursor: pointer; }
        button.tab.active { background: #c9b88a; color: #0d1410; border-color: #c9b88a; }
        .grid-line { color: #1f2a23; }
        table.dense { width: 100%; border-collapse: collapse; font-size: 10.5px; font-family: "JetBrains Mono", monospace; }
        table.dense th, table.dense td { padding: 4px 8px; text-align: right; border-bottom: 1px solid #1a2620; font-variant-numeric: tabular-nums; letter-spacing: -0.01em; }
        table.dense th { color: #6b8970; font-weight: 400; text-transform: uppercase; letter-spacing: 0.1em; font-size: 9.5px; text-align: right; }
        table.dense td:first-child, table.dense th:first-child { text-align: left; color: #8a9b8e; }
        table.dense tr:hover { background: rgba(201,184,138,0.04); }
        table.dense td[title] { cursor: help; position: relative; }
        table.dense td[title]:hover { background: rgba(201,184,138,0.12); }
        .accent { color: #c9b88a; }
        .pos { color: #7fb88f; }
        .neg { color: #c97f7f; }
        .ghost { color: #4a5a4f; }
        /* カスタムツールチップ */
        [data-tooltip] { position: relative; cursor: help; }
        [data-tooltip]:hover::after {
          content: attr(data-tooltip);
          position: absolute;
          bottom: calc(100% + 6px); left: 50%; transform: translateX(-50%);
          background: #0d1410; border: 1px solid #c9b88a; color: #d4d8d3;
          padding: 8px 12px; font-size: 10px; font-family: "JetBrains Mono", monospace;
          white-space: pre; line-height: 1.5; z-index: 1000;
          box-shadow: 0 4px 16px rgba(0,0,0,0.5); pointer-events: none;
          letter-spacing: 0;
        }
      `}</style>

      {/* HEADER */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"baseline", marginBottom:"24px", paddingBottom:"16px", borderBottom:"1px solid #2a3a30" }}>
        <div>
          <div style={{ fontFamily:'"Cormorant Garamond", serif', fontSize:"32px", fontWeight:500, color:"#e8e3d0", letterSpacing:"0.02em" }}>
            漢方 ・ 商材シミュレーター
          </div>
          <div style={{ fontSize:"10px", letterSpacing:"0.3em", color:"#6b8970", textTransform:"uppercase", marginTop:"4px" }}>
            Cohort Repeat Model · {MONTHS} Month Projection
          </div>
        </div>
        <div style={{ textAlign:"right" }}>
          <div style={{ fontSize:"10px", color:"#6b8970", letterSpacing:"0.2em" }}>
            /// {productKey} ///
          </div>
          <div style={{ fontSize:"11px", color:"#c9b88a", letterSpacing:"0.1em", marginTop:"4px", fontVariantNumeric:"tabular-nums" }}>
            {ymLabel(0)} → {ymLabel(MONTHS-1)}
          </div>
        </div>
      </div>

      {/* メインレイアウト 左:設定 / 右:結果 */}
      <div style={{ display:"grid", gridTemplateColumns:"320px 1fr", gap:"20px" }}>
        
        {/* === 左パネル：設定 === */}
        <div style={{ display:"flex", flexDirection:"column", gap:"16px" }}>
          
          {/* 商品選択 */}
          <div className="panel">
            <div className="panel-title">商品 / シミュレーション期間</div>
            <div style={{ padding:"12px 14px" }}>
              <select value={productKey} onChange={e => handleProductChange(e.target.value)}>
                {Object.keys(PRODUCT_PRESETS).map(k => <option key={k} value={k}>{k}</option>)}
              </select>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"8px", marginTop:"10px" }}>
                <div>
                  <div style={{ fontSize:"9.5px", color:"#8a9b8e", marginBottom:"3px" }}>開始年</div>
                  <select value={startYear} onChange={e => setStartYear(parseInt(e.target.value))}>
                    {[2023,2024,2025,2026,2027,2028,2029,2030].map(y => <option key={y} value={y}>{y}年</option>)}
                  </select>
                </div>
                <div>
                  <div style={{ fontSize:"9.5px", color:"#8a9b8e", marginBottom:"3px" }}>開始月</div>
                  <select value={startMonth} onChange={e => setStartMonth(parseInt(e.target.value))}>
                    {[1,2,3,4,5,6,7,8,9,10,11,12].map(m => <option key={m} value={m}>{m}月</option>)}
                  </select>
                </div>
              </div>
              <div style={{ fontSize:"9.5px", color:"#6b8970", marginTop:"8px", lineHeight:1.5 }}>
                {ymLabel(0)} 〜 {ymLabel(MONTHS-1)} ({MONTHS}ヶ月)
              </div>
            </div>
          </div>

          {/* 新規獲得 */}
          <div className="panel">
            <div className="panel-title">新規獲得 (月次デフォルト)</div>
            <div style={{ padding:"12px 14px", display:"flex", flexDirection:"column", gap:"10px" }}>
              <SliderInput label="月間新規件数" value={newPerMonth} onChange={setNewPerMonth} min={0} max={3000} step={10} unit="件" />
              <SliderInput label="出荷CPO" value={cpo} onChange={setCpo} min={0} max={30000} step={100} unit="円" />
              <div style={{ fontSize:"9.5px", color:"#6b8970", lineHeight:1.5, marginTop:"4px" }}>
                これは全月の<span className="accent">デフォルト値</span>。<br/>
                月別に変更したい場合は<span className="accent">「月次入力」タブ</span>で個別編集
              </div>
            </div>
          </div>

          {/* 価格・原価 */}
          <div className="panel">
            <div className="panel-title">通常コース 価格 / 原価 (税込)</div>
            <div style={{ padding:"12px 14px", display:"grid", gridTemplateColumns:"1fr 1fr", gap:"8px 12px" }}>
              <Field label="初回価格(1袋)" v={params.price_first} onC={v => updateParam('price_first', v)} />
              <Field label="2袋セット" v={params.price_2nd} onC={v => updateParam('price_2nd', v)} />
              <Field label="1袋原価" v={params.cost_1bag} onC={v => updateParam('cost_1bag', v)} />
              <Field label="2袋原価" v={params.cost_2bag} onC={v => updateParam('cost_2bag', v)} />
            </div>
            <div style={{ padding:"4px 14px 14px 14px" }}>
              <SliderInput label="決済手数料率" value={params.payment_fee_rate*100} onChange={v => updateParam('payment_fee_rate', v/100)} min={0} max={10} step={0.1} unit="%" small />
            </div>
          </div>

          {/* 同梱物・チャットボット */}
          <div className="panel">
            <div className="panel-title">同梱物 (k回目別単価) / Chatbot</div>
            <div style={{ padding:"12px 14px", display:"grid", gridTemplateColumns:"1fr 1fr", gap:"8px 12px" }}>
              <Field label="初回同梱" v={params.packaging_unit_costs?.[1] ?? 59} onC={v => setParams(p => ({...p, packaging_unit_costs:{...(p.packaging_unit_costs||{}), 1:v}}))} />
              <Field label="2回目同梱" v={params.packaging_unit_costs?.[2] ?? 57} onC={v => setParams(p => ({...p, packaging_unit_costs:{...(p.packaging_unit_costs||{}), 2:v}}))} />
              <Field label="3回目同梱" v={params.packaging_unit_costs?.[3] ?? 55} onC={v => setParams(p => ({...p, packaging_unit_costs:{...(p.packaging_unit_costs||{}), 3:v}}))} />
              <Field label="4回目〜" v={params.packaging_unit_costs?.default ?? 20} onC={v => setParams(p => ({...p, packaging_unit_costs:{...(p.packaging_unit_costs||{}), default:v}}))} />
              <Field label="Chatbot単価" v={params.chatbot_unit ?? 100} onC={v => updateParam('chatbot_unit', v)} />
            </div>
            <div style={{ padding:"4px 14px 12px 14px", fontSize:"9.5px", color:"#6b8970", lineHeight:1.5 }}>
              ※ 同梱物はk回目別の単価で計算 (Excel仕様)<br/>
              ※ Chatbotアップセル費 = 新規 × 単価
            </div>
          </div>

          {/* 配送費 */}
          <div className="panel">
            <div className="panel-title">配送費 (出荷1件あたり)</div>
            <div style={{ padding:"12px 14px" }}>
              <div style={{ marginBottom:"10px" }}>
                <div style={{ fontSize:"9.5px", color:"#8a9b8e", marginBottom:"3px" }}>配送方法</div>
                <select value={params.shipping_method || "メール便"} onChange={e => {
                  const method = e.target.value;
                  // 配送方法に応じて単価を自動セット (ユーザーは後で編集可)
                  const defaults = { "メール便": 158, "宅配便(ゆうパック)": 500, "宅配便(ヤマト)": 600, "ネコポス": 250, "クリックポスト": 185 };
                  setParams(p => ({ ...p, shipping_method: method, mail_shipping: defaults[method] ?? p.mail_shipping }));
                }}>
                  <option>メール便</option>
                  <option>クリックポスト</option>
                  <option>ネコポス</option>
                  <option>宅配便(ゆうパック)</option>
                  <option>宅配便(ヤマト)</option>
                </select>
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"8px 12px" }}>
                <Field label={`${params.shipping_method || "メール便"}単価`} v={params.mail_shipping} onC={v => updateParam('mail_shipping', v)} />
                <Field label="ピッキング単価" v={params.picking_cost} onC={v => updateParam('picking_cost', v)} />
              </div>
              <div style={{ marginTop:"10px", fontSize:"10px", color:"#c9b88a", borderTop:"1px solid #2a3a30", paddingTop:"8px", display:"flex", justifyContent:"space-between" }}>
                <span style={{ color:"#6b8970" }}>1件あたり配送費合計</span>
                <span className="num">{fmt((params.mail_shipping || 0) + (params.picking_cost || 0))}円</span>
              </div>
            </div>
          </div>

          {/* 年間コース */}
          <div className="panel">
            <div className="panel-title">年間コース 価格 / 原価 (税込)</div>
            <div style={{ padding:"12px 14px" }}>
              <SliderInput label="初回年間コース割合" value={params.annual_uplift*100} onChange={v => updateParam('annual_uplift', v/100)} min={0} max={100} step={1} unit="%" small />
              <div style={{ fontSize:"9.5px", color:"#6b8970", marginTop:"4px", marginBottom:"10px", lineHeight:1.5 }}>
                新規申込時点で年間コースで申込む比率<br/>
                (通常コースから年間への途中切替は扱わない)
              </div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"8px 12px" }}>
                <Field label="初回(2袋分価格)" v={params.price_annual_first} onC={v => updateParam('price_annual_first', v)} />
                <Field label="2回目以降(3袋分)" v={params.price_annual_2nd} onC={v => updateParam('price_annual_2nd', v)} />
                <Field label="初回原価(3袋)" v={params.cost_annual_first} onC={v => updateParam('cost_annual_first', v)} />
                <Field label="2回目原価(3袋)" v={params.cost_annual_2nd} onC={v => updateParam('cost_annual_2nd', v)} />
              </div>
              <div style={{ fontSize:"9px", color:"#4a5a4f", marginTop:"8px", lineHeight:1.5 }}>
                ※ 年間コースは初回3袋(うち1袋無料)、3ヶ月毎に3袋配送
              </div>
            </div>
          </div>

          {/* リピート率 */}
          <div className="panel">
            <div className="panel-title">通常コース リピート率</div>
            <div style={{ padding:"12px 14px", display:"flex", flexDirection:"column", gap:"6px" }}>
              <SliderInput label="2回目" value={params.r_2*100} onChange={v => updateParam('r_2', v/100)} min={0} max={100} step={1} unit="%" small />
              <SliderInput label="3回目" value={params.r_3*100} onChange={v => updateParam('r_3', v/100)} min={0} max={100} step={1} unit="%" small />
              <SliderInput label="4回目" value={params.r_4*100} onChange={v => updateParam('r_4', v/100)} min={0} max={100} step={1} unit="%" small />
              <SliderInput label="5回目" value={params.r_5*100} onChange={v => updateParam('r_5', v/100)} min={0} max={100} step={1} unit="%" small />
              <SliderInput label="6-12回目" value={params.r_6*100} onChange={v => updateParam('r_6', v/100)} min={0} max={100} step={1} unit="%" small />
              <SliderInput label="13回目〜" value={params.r_7plus*100} onChange={v => updateParam('r_7plus', v/100)} min={0} max={100} step={1} unit="%" small />
              <SliderInput label="返品率" value={params.return_rate*100} onChange={v => updateParam('return_rate', v/100)} min={0} max={30} step={0.5} unit="%" small />
            </div>
          </div>

          {/* 年間リピート率 */}
          <div className="panel">
            <div className="panel-title">年間コース リピート率</div>
            <div style={{ padding:"12px 14px", display:"flex", flexDirection:"column", gap:"6px" }}>
              <SliderInput label="2回目" value={params.ar_2*100} onChange={v => updateParam('ar_2', v/100)} min={0} max={100} step={1} unit="%" small />
              <SliderInput label="3回目" value={params.ar_3*100} onChange={v => updateParam('ar_3', v/100)} min={0} max={100} step={1} unit="%" small />
              <SliderInput label="4回目" value={params.ar_4*100} onChange={v => updateParam('ar_4', v/100)} min={0} max={100} step={1} unit="%" small />
              <SliderInput label="5回目" value={params.ar_5*100} onChange={v => updateParam('ar_5', v/100)} min={0} max={100} step={1} unit="%" small />
              <SliderInput label="6-12回目" value={params.ar_6*100} onChange={v => updateParam('ar_6', v/100)} min={0} max={100} step={1} unit="%" small />
              <SliderInput label="13回目〜" value={params.ar_7plus*100} onChange={v => updateParam('ar_7plus', v/100)} min={0} max={100} step={1} unit="%" small />
            </div>
          </div>
        </div>

        {/* === 右パネル：結果 === */}
        <div style={{ display:"flex", flexDirection:"column", gap:"20px" }}>
          
          {/* 通期サマリー (最重要) */}
          <div className="panel" style={{ borderColor:"#c9b88a" }}>
            <div className="panel-title" style={{ color:"#c9b88a", borderBottomColor:"#c9b88a", display:"flex", justifyContent:"space-between" }}>
              <span>通期サマリー — 売上 / 営業利益 / 広告費</span>
              {Object.keys(actuals).length > 0 && (
                <span style={{ fontSize:"9px", color:"#7fb88f", fontFamily:'"JetBrains Mono", monospace', letterSpacing:"normal", textTransform:"none" }}>
                  ● 実績入力 {Object.keys(actuals).length}ヶ月分を反映中
                </span>
              )}
            </div>
            <div style={{ padding:"0", overflowX:"auto" }}>
              <table className="dense" style={{ fontSize:"12px" }}>
                <thead>
                  <tr style={{ borderBottom:"1px solid #2a3a30" }}>
                    <th style={{ textAlign:"left", padding:"10px 14px", color:"#6b8970" }}>期</th>
                    <th style={{ padding:"10px 14px", color:"#6b8970" }}>期間</th>
                    <th style={{ padding:"10px 14px", color:"#6b8970" }}>新規件数</th>
                    <th style={{ padding:"10px 14px", color:"#c9b88a", fontSize:"10.5px" }}>売上 (税抜)</th>
                    <th style={{ padding:"10px 14px", color:"#6b8970" }}>粗利</th>
                    <th style={{ padding:"10px 14px", color:"#6b8970" }}>粗利率</th>
                    <th style={{ padding:"10px 14px", color:"#c9b88a", fontSize:"10.5px" }}>営業利益</th>
                    <th style={{ padding:"10px 14px", color:"#6b8970" }}>利益率</th>
                    <th style={{ padding:"10px 14px", color:"#c9b88a", fontSize:"10.5px" }}>広告費</th>
                    <th style={{ padding:"10px 14px", color:"#6b8970" }}>広告比率</th>
                    <th style={{ padding:"10px 14px", color:"#6b8970" }}>平均CPO</th>
                  </tr>
                </thead>
                <tbody>
                  {yearlySummary.map(y => (
                    <tr key={y.period} style={{ borderBottom:"1px solid #1a2620" }}>
                      <td style={{ padding:"12px 14px", color:"#c9b88a", fontWeight:600, fontSize:"13px" }} title={`シミュレーション開始から${y.period}年目\n${y.startLabel} 〜 ${y.endLabel} (${y.months}ヶ月)`}>{y.period}期目</td>
                      <td style={{ padding:"12px 14px", color:"#8a9b8e" }}>{y.startLabel} 〜 {y.endLabel}{y.months<12?` (${y.months}ヶ月)`:""}</td>
                      <td className="num" title={`${y.period}期目の新規件数合計\n通常 ${fmt(y.newN)}件 + 年間 ${fmt(y.newA)}件 = ${fmt(y.newCount)}件`}>{fmt(y.newCount)}<span style={{color:"#6b8970",fontSize:"10px",marginLeft:3}}>件</span></td>
                      <td className="num" style={{color:"#c9b88a",fontWeight:600,fontSize:"13px"}} title={`${y.period}期目 売上(税抜・返品後)\n通常 ${fmt(y.revenueNormal)} + 年間 ${fmt(y.revenueAnnual)} = ${fmt(y.revenue)}円`}>{fmtJp(y.revenue)}<span style={{color:"#6b8970",fontSize:"10px",marginLeft:3,fontWeight:400}}>円</span></td>
                      <td className="num" title={`${y.period}期目 粗利 = 売上(${fmt(y.revenue)}) - 原価(${fmt(y.cost)})\n= ${fmt(y.grossProfit)}円`}>{fmtJp(y.grossProfit)}<span style={{color:"#6b8970",fontSize:"10px",marginLeft:3}}>円</span></td>
                      <td className="num" style={{color:y.grossMargin>=0.5?"#7fb88f":"#8a9b8e"}}>{(y.grossMargin*100).toFixed(1)}<span style={{color:"#6b8970",fontSize:"10px"}}>%</span></td>
                      <td className="num" style={{color:y.operatingProfit>=0?"#7fb88f":"#c97f7f",fontWeight:600,fontSize:"13px"}} title={`${y.period}期目 営業利益\n= 粗利 - 諸経費(広告${fmt(y.adCost)} + 配送${fmt(y.shippingCost)} + 同梱${fmt(y.packagingCost)} + 決済${fmt(y.paymentFee)} + 固定${fmt(y.fixedCost)})\n= ${fmt(y.operatingProfit)}円`}>{fmtJp(y.operatingProfit)}<span style={{color:"#6b8970",fontSize:"10px",marginLeft:3,fontWeight:400}}>円</span></td>
                      <td className="num" style={{color:y.opMargin>=0.1?"#7fb88f":y.opMargin>=0?"#8a9b8e":"#c97f7f"}}>{(y.opMargin*100).toFixed(1)}<span style={{color:"#6b8970",fontSize:"10px"}}>%</span></td>
                      <td className="num" style={{color:"#c9b88a",fontWeight:600,fontSize:"13px"}} title={`${y.period}期目 広告費\n= 新規${fmt(y.newCount)}件 × CPO${fmt(cpo)}円\n= ${fmt(y.adCost)}円`}>{fmtJp(y.adCost)}<span style={{color:"#6b8970",fontSize:"10px",marginLeft:3,fontWeight:400}}>円</span></td>
                      <td className="num" style={{color:y.adRatio<=0.3?"#7fb88f":y.adRatio<=0.5?"#c9b88a":"#c97f7f"}} title={`広告費比率 = 広告費 / 売上\n= ${fmt(y.adCost)} / ${fmt(y.revenue)}\n= ${(y.adRatio*100).toFixed(1)}%\n\n目安: 30%以下=◎ / 50%以下=要注視 / 50%超=要改善`}>{(y.adRatio*100).toFixed(1)}<span style={{color:"#6b8970",fontSize:"10px"}}>%</span></td>
                      <td className="num" title={`${y.period}期目の平均CPO\n= 広告費(${fmt(y.adCost)}) / 新規件数(${fmt(y.newCount)})\n= ${fmt(y.avgCpo)}円`}>{fmt(y.avgCpo)}<span style={{color:"#6b8970",fontSize:"10px",marginLeft:3}}>円</span></td>
                    </tr>
                  ))}
                  {/* 累計行 */}
                  <tr style={{ borderTop:"2px solid #2a3a30", background:"rgba(201,184,138,0.04)" }}>
                    <td style={{ padding:"12px 14px", color:"#c9b88a", fontWeight:600 }}>累計</td>
                    <td style={{ padding:"12px 14px", color:"#8a9b8e" }}>{ymLabel(0)} 〜 {ymLabel(MONTHS-1)}</td>
                    <td className="num">{fmt(total.newCount)}<span style={{color:"#6b8970",fontSize:"10px",marginLeft:3}}>件</span></td>
                    <td className="num" style={{color:"#c9b88a",fontWeight:600,fontSize:"13px"}}>{fmtJp(total.revenue)}<span style={{color:"#6b8970",fontSize:"10px",marginLeft:3,fontWeight:400}}>円</span></td>
                    <td className="num">{fmtJp(total.grossProfit)}<span style={{color:"#6b8970",fontSize:"10px",marginLeft:3}}>円</span></td>
                    <td className="num">{(total.revenue?total.grossProfit/total.revenue*100:0).toFixed(1)}<span style={{color:"#6b8970",fontSize:"10px"}}>%</span></td>
                    <td className="num" style={{color:total.operatingProfit>=0?"#7fb88f":"#c97f7f",fontWeight:600,fontSize:"13px"}}>{fmtJp(total.operatingProfit)}<span style={{color:"#6b8970",fontSize:"10px",marginLeft:3,fontWeight:400}}>円</span></td>
                    <td className="num">{(total.revenue?total.operatingProfit/total.revenue*100:0).toFixed(1)}<span style={{color:"#6b8970",fontSize:"10px"}}>%</span></td>
                    <td className="num" style={{color:"#c9b88a",fontWeight:600,fontSize:"13px"}}>{fmtJp(total.adCost)}<span style={{color:"#6b8970",fontSize:"10px",marginLeft:3,fontWeight:400}}>円</span></td>
                    <td className="num">{(total.revenue?total.adCost/total.revenue*100:0).toFixed(1)}<span style={{color:"#6b8970",fontSize:"10px"}}>%</span></td>
                    <td className="num">—</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* KPIカード */}
          <div style={{ display:"grid", gridTemplateColumns:"repeat(6, 1fr)", gap:"12px" }}>
            <KPI label={`${MONTHS}ヶ月売上`} value={fmtM(total.revenue)} unit="円" sub={`詳細: ${fmt(total.revenue)}円`} tone="primary" tooltip={`全${MONTHS}ヶ月の売上(税抜・返品後)合計\n= Σ各月の売上\n= ${fmt(total.revenue)}円`} />
            <KPI label="累計粗利" value={fmtM(total.grossProfit)} unit="円" sub={`粗利率 ${fmtPct(total.revenue ? total.grossProfit/total.revenue : 0)}`} tone="primary" tooltip={`累計粗利 = Σ各月の(売上 - 原価)\n= ${fmt(total.grossProfit)}円\n粗利率 = 累計粗利 / 累計売上 = ${(total.revenue?total.grossProfit/total.revenue*100:0).toFixed(1)}%`} />
            <KPI label="累計営業利益" value={fmtM(total.operatingProfit)} unit="円" sub={`利益率 ${fmtPct(total.revenue ? total.operatingProfit/total.revenue : 0)}`} tone={total.operatingProfit>=0?"pos":"neg"} tooltip={`累計営業利益 = 累計粗利 - 累計(広告+配送+同梱+決済+固定)\n= ${fmt(total.grossProfit)} - ${fmt(total.grossProfit - total.operatingProfit)}\n= ${fmt(total.operatingProfit)}円`} />
            <KPI label="累計新規" value={fmt(total.newCount)} unit="件" sub="期間累計" tone="primary" tooltip={`累計新規件数 = Σ各月の新規\n各月の新規 = 月別入力値 (デフォルト ${newPerMonth}件)\n= ${fmt(total.newCount)}件`} />
            <KPI label="LTV (実績)" value={fmt(ltvMargin)} unit="円/人" sub="期間累計粗利÷新規" tone="primary" tooltip={`実績LTV(シミュレーション期間中の累計粗利 ÷ 累計新規)\n= ${fmt(total.grossProfit)} / ${fmt(total.newCount)}\n= ${fmt(ltvMargin)}円/人\n\nCPO ${fmt(cpo)}円との比較: ${(ltvMargin/cpo).toFixed(2)}倍 ${ltvMargin>=cpo?"(回収可)":"(未回収)"}\n\n※ 期間ベース(1年/2年/1.5年など)の理論LTVは「残存分析」タブ参照`} />
            <KPI label="損益分岐月" value={breakEvenMonth>0 ? `${ymLabel(breakEvenMonth-1)}` : "—"} sub={breakEvenMonth>0 ? `${breakEvenMonth}ヶ月目で回収` : "未回収"} tone={breakEvenMonth>0?"pos":"neg"} tooltip={breakEvenMonth>0 ? `累計営業利益が初めて0以上になる月\n= ${ymLabel(breakEvenMonth-1)} (${breakEvenMonth}ヶ月目)\nそれまでの累計赤字を、リピート利益で回収` : "シミュレーション期間内に累計が黒字化しません"} />
          </div>

          {/* LTV比較バー (常時表示) */}
          <div className="panel">
            <div className="panel-title" style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <span>理論LTV比較 — 1人新規が経過月数内に生む {ltvMode==="sales"?"売上":"粗利"} (加重平均)</span>
              <span style={{ display:"flex", gap:"4px" }}>
                <button className={`tab ${ltvMode==="sales"?"active":""}`} onClick={() => setLtvMode("sales")} style={{padding:"3px 10px", fontSize:9}}>売上LTV</button>
                <button className={`tab ${ltvMode==="gross"?"active":""}`} onClick={() => setLtvMode("gross")} style={{padding:"3px 10px", fontSize:9}}>粗利LTV</button>
              </span>
            </div>
            <div style={{ padding:"12px 14px", display:"grid", gridTemplateColumns:"repeat(5, 1fr)", gap:"10px" }}>
              {ltvHorizons.map(({h,d,l}) => {
                const ltvVal = ltvMode==="sales" ? d.ltvSalesBlended : d.ltvGrossBlended;
                const ratio = ltvVal / cpo;
                return (
                  <div key={h} style={{ padding:"10px 12px", border: "1px solid #2a3a30", background: ratio >= 1 ? "rgba(127,184,143,0.06)" : "rgba(201,127,127,0.04)" }}
                    title={`${l}\n\n通常コース: ${fmt(ltvMode==="sales"?d.ltvSalesNormal:d.ltvGrossNormal)}円 (確率重み 1)\n年間コース: ${fmt(ltvMode==="sales"?d.ltvSalesAnnual:d.ltvGrossAnnual)}円 (確率重み 1)\n\n加重平均(初回年間コース割合${(params.annual_uplift*100).toFixed(0)}%)\n= 通常×${((1-params.annual_uplift)*100).toFixed(0)}% + 年間×${(params.annual_uplift*100).toFixed(0)}%\n= ${fmt(ltvVal)}円\n\n${ltvMode==="sales"?"売上LTV(税抜・返品なし) — Excelの定義と一致":"粗利LTV = 売上 - 原価 - 配送 - 決済手数"}`}>
                    <div style={{ fontSize:"9px", color:"#6b8970", letterSpacing:"0.15em", textTransform:"uppercase", marginBottom:"4px" }}>{l}</div>
                    <div style={{ fontFamily:'"JetBrains Mono", monospace', fontSize:"22px", fontWeight:600, color: ratio >= 1 ? "#7fb88f":"#c97f7f", lineHeight:1, fontVariantNumeric:"tabular-nums", letterSpacing:"-0.02em" }}>
                      {fmt(ltvVal)}<span style={{ fontSize:"11px", color:"#6b8970", marginLeft:"3px", fontWeight:400 }}>円</span>
                    </div>
                    <div style={{ fontSize:"9px", color:"#6b8970", marginTop:"4px" }}>
                      vs CPO: <span className={ratio>=1?"pos":"neg"} style={{fontWeight:600}}>{ratio.toFixed(2)}x</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* チャート1: 月次 売上・粗利・営業利益 */}
          <div className="panel">
            <div className="panel-title" style={{display:"flex", justifyContent:"space-between"}}>
              <span>月次推移 — 売上 / 粗利 / 営業利益</span>
              {Object.keys(actuals).length > 0 && <span style={{ fontSize:"9px", color:"#7fb88f", letterSpacing:"normal", textTransform:"none", fontFamily:'"JetBrains Mono", monospace' }}>緑帯=実績期間</span>}
            </div>
            <div style={{ padding:"16px 12px 8px 12px", height:"260px" }}>
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={results}>
                  <CartesianGrid stroke="#1f2a23" strokeDasharray="2 2" />
                  <XAxis dataKey="month" tick={{ fill:"#6b8970", fontSize:10, fontFamily:"JetBrains Mono, monospace" }} stroke="#2a3a30" tickFormatter={m => m%6===1?ymShort(m-1):""} />
                  <YAxis tick={{ fill:"#6b8970", fontSize:10, fontFamily:'"JetBrains Mono", monospace' }} stroke="#2a3a30" tickFormatter={v => v>=100000000 ? (v/100000000).toFixed(1)+"億" : v>=10000 ? Math.round(v/10000)+"万" : v} />
                  <Tooltip 
                    contentStyle={{ background:"#0d1410", border:"1px solid #c9b88a", fontSize:11, fontFamily:"inherit" }}
                    labelStyle={{ color:"#c9b88a" }}
                    itemStyle={{ color:"#d4d8d3" }}
                    formatter={(v) => fmt(v)+"円"}
                    labelFormatter={l => {
                      const r = results[l-1];
                      return `${ymLabel(l-1)} (${l}ヶ月目)${r&&r.isActual?" ● 実績":""}`;
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize:10, color:"#6b8970" }} />
                  {/* 実績期間ハイライト */}
                  {results.map((r, i) => r.isActual ? (
                    <ReferenceLine key={`act-${i}`} x={r.month} stroke="#7fb88f" strokeOpacity={0.15} strokeWidth={20} />
                  ) : null)}
                  <Bar dataKey="revenue" name="売上" fill="#3a5544" />
                  <Line type="monotone" dataKey="grossProfit" name="粗利" stroke="#c9b88a" strokeWidth={1.5} dot={false} />
                  <Line type="monotone" dataKey="operatingProfit" name="営業利益" stroke="#7fb88f" strokeWidth={2} dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* チャート2: 累計利益 + 件数 */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"20px" }}>
            <div className="panel">
              <div className="panel-title">累計営業利益</div>
              <div style={{ padding:"16px 12px 8px 12px", height:"220px" }}>
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={results}>
                    <CartesianGrid stroke="#1f2a23" strokeDasharray="2 2" />
                    <XAxis dataKey="month" tick={{ fill:"#6b8970", fontSize:10, fontFamily:"JetBrains Mono, monospace" }} stroke="#2a3a30" tickFormatter={m => m%6===1?ymShort(m-1):""} />
                    <YAxis tick={{ fill:"#6b8970", fontSize:10, fontFamily:'"JetBrains Mono", monospace' }} stroke="#2a3a30" tickFormatter={v => v>=100000000 ? Math.round(v/100000000)+"億" : v>=10000 ? Math.round(v/10000)+"万" : v} />
                    <Tooltip 
                      contentStyle={{ background:"#0d1410", border:"1px solid #c9b88a", fontSize:11, fontFamily:"inherit" }}
                      formatter={(v) => fmt(v)+"円"}
                      labelFormatter={l => `${ymLabel(l-1)} (${l}ヶ月目)`}
                    />
                    <Line type="monotone" dataKey="cumProfit" name="累計利益" stroke="#c9b88a" strokeWidth={2} dot={false} />
                  </ComposedChart>
                </ResponsiveContainer>
              </div>
            </div>
            <div className="panel">
              <div className="panel-title">出荷件数 (新規 / リピート)</div>
              <div style={{ padding:"16px 12px 8px 12px", height:"220px" }}>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={results}>
                    <CartesianGrid stroke="#1f2a23" strokeDasharray="2 2" />
                    <XAxis dataKey="month" tick={{ fill:"#6b8970", fontSize:10, fontFamily:"JetBrains Mono, monospace" }} stroke="#2a3a30" tickFormatter={m => m%6===1?ymShort(m-1):""} />
                    <YAxis tick={{ fill:"#6b8970", fontSize:10, fontFamily:"JetBrains Mono, monospace" }} stroke="#2a3a30" />
                    <Tooltip 
                      contentStyle={{ background:"#0d1410", border:"1px solid #c9b88a", fontSize:11, fontFamily:"inherit" }}
                      formatter={(v) => fmt(v)+"件"}
                      labelFormatter={l => `${ymLabel(l-1)} (${l}ヶ月目)`}
                    />
                    <Legend wrapperStyle={{ fontSize:10 }} />
                    <Bar dataKey="newCount" name="新規" stackId="a" fill="#c9b88a" />
                    <Bar dataKey="repeatCount" name="リピート" stackId="a" fill="#3a5544" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          {/* タブ切替 */}
          <div style={{ display:"flex", gap:"8px" }}>
            <button className={`tab ${viewMode==="monthly"?"active":""}`} onClick={() => setViewMode("monthly")}>月次PL</button>
            <button className={`tab ${viewMode==="actuals"?"active":""}`} onClick={() => setViewMode("actuals")}>月次入力</button>
            <button className={`tab ${viewMode==="retention"?"active":""}`} onClick={() => setViewMode("retention")}>残存分析</button>
            <button className={`tab ${viewMode==="cohort"?"active":""}`} onClick={() => setViewMode("cohort")}>コホート表</button>
          </div>

          {/* === 月次PLビュー === */}
          {viewMode === "monthly" && (
            <div className="panel" style={{ overflowX:"auto" }}>
              <div className="panel-title">月次損益計算 (全{MONTHS}ヶ月)</div>
              <div style={{ padding:"4px 14px 14px 14px", maxHeight:"500px", overflowY:"auto" }}>
                <table className="dense">
                  <thead style={{ position:"sticky", top:0, background:"#0d1410" }}>
                    <tr>
                      <th>年月</th>
                      <th>新規(通常)</th><th>新規(年間)</th>
                      <th>リピ(通常)</th><th>リピ(年間)</th>
                      <th>合計</th>
                      <th>売上(通常)</th><th>売上(年間)</th><th>売上計</th>
                      <th>原価</th><th>粗利</th>
                      <th>広告費</th><th>{params.shipping_method || "メール便"}</th><th>ピッキング</th><th>同梱</th><th>Chatbot</th><th>決済</th><th>固定</th>
                      <th>営業利益</th><th>累計</th>
                    </tr>
                  </thead>
                  <tbody>
                    {results.map((r, idx) => {
                      const t = idx;
                      return (
                      <tr key={r.month} style={{ background: r.isActual ? "rgba(127,184,143,0.06)" : "transparent" }} title={r.isActual ? `この月は実績データが入力されています` : undefined}>
                        <td className="accent" title={`${r.month}ヶ月目`}>
                          {r.isActual && <span style={{color:"#7fb88f",marginRight:4,fontSize:9}}>●</span>}
                          {ymLabel(t)}
                        </td>
                        <td title={`通常コース新規\n= 月別新規(${r.newCount}) × (1 - 初回年間コース割合${(params.annual_uplift*100).toFixed(0)}%)\n= ${r.newN}件`}>{fmt(r.newN)}</td>
                        <td className="accent" title={`年間コース新規\n= 月別新規(${r.newCount}) × 初回年間コース割合(${(params.annual_uplift*100).toFixed(0)}%)\n= ${r.newA}件`}>{fmt(r.newA)}</td>
                        <td className="ghost" title={`通常コース リピート合計\n各k回目: t-${'lag(k)'}月の(k-1)回目 × R(k)\n= ${r.repeatN}件`}>{fmt(r.repeatN)}</td>
                        <td className="ghost" title={`年間コース リピート合計\n各k回目: t-3月の(k-1)回目 × AR(k)\n= ${r.repeatA}件`}>{fmt(r.repeatA)}</td>
                        <td title={`総件数 = 通常新規(${r.newN}) + 年間新規(${r.newA}) + 通常リピ(${r.repeatN}) + 年間リピ(${r.repeatA}) = ${r.totalCount}件`}>{fmt(r.totalCount)}</td>
                        <td title={`通常コース売上(税抜・返品後)\n= [新規 × 初回(${params.price_first}/1.1) + リピ × 2袋セット(${params.price_2nd}/1.1)] × (1-返品率)\n= ${fmt(r.revenueNormal)}円`}>{fmt(r.revenueNormal)}</td>
                        <td className="accent" title={`年間コース売上(税抜・返品後)\n= [新規 × 年間初回(${params.price_annual_first}/1.1) + リピ × 年間2回目(${params.price_annual_2nd}/1.1)] × (1-返品率)\n= ${fmt(r.revenueAnnual)}円`}>{fmt(r.revenueAnnual)}</td>
                        <td title={`売上合計 = 通常(${fmt(r.revenueNormal)}) + 年間(${fmt(r.revenueAnnual)}) = ${fmt(r.revenue)}円`}>{fmt(r.revenue)}</td>
                        <td className="ghost" title={`原価\n通常: 新規×1袋(${params.cost_1bag}) + リピ×2袋(${params.cost_2bag})\n年間: 新規×3袋(${params.cost_annual_first}) + リピ×3袋(${params.cost_annual_2nd})\n= ${fmt(r.cost)}円`}>{fmt(r.cost)}</td>
                        <td title={`粗利 = 売上(${fmt(r.revenue)}) - 原価(${fmt(r.cost)}) = ${fmt(r.grossProfit)}円\n粗利率 = ${(r.grossProfit/r.revenue*100).toFixed(1)}%`}>{fmt(r.grossProfit)}</td>
                        <td className="ghost" title={`広告費 = 新規合計(${r.newCount}) × CPO(${cpo}) = ${fmt(r.adCost)}円`}>{fmt(r.adCost)}</td>
                        <td className="ghost" title={`${params.shipping_method || "メール便"} = 合計件数(${r.totalCount}) × ${params.mail_shipping}円 = ${fmt(r.mailCost)}円`}>{fmt(r.mailCost)}</td>
                        <td className="ghost" title={`ピッキング費 = 合計件数(${r.totalCount}) × ${params.picking_cost}円 = ${fmt(r.pickCost)}円`}>{fmt(r.pickCost)}</td>
                        <td className="ghost" title={`同梱物 (k回目別単価)\n初回59円, 2回目57円, 3回目55円, 4回目以降20円\n合計件数(${r.totalCount}件) × 各単価\n= ${fmt(r.packagingCost)}円`}>{fmt(r.packagingCost)}</td>
                        <td className="ghost" title={`Chatbotアップセル費 = 新規(${r.newCount}) × ${params.chatbot_unit||0}円 = ${fmt(r.chatbotCost||0)}円`}>{fmt(r.chatbotCost||0)}</td>
                        <td className="ghost" title={`決済手数料 = 売上(${fmt(r.revenue)}) × ${(params.payment_fee_rate*100).toFixed(1)}% = ${fmt(r.paymentFee)}円`}>{fmt(r.paymentFee)}</td>
                        <td className="ghost" title={`月次固定費 = ${fmt(r.fixedCost)}円`}>{fmt(r.fixedCost)}</td>
                        <td className={r.operatingProfit>=0?"pos":"neg"} title={`営業利益 = 粗利 - 諸経費\n= ${fmt(r.grossProfit)} - ${fmt(r.expenses)}\n= ${fmt(r.operatingProfit)}円\n営業利益率 = ${(r.operatingProfit/r.revenue*100).toFixed(1)}%`}>{fmt(r.operatingProfit)}</td>
                        <td className={r.cumProfit>=0?"pos":"neg"} title={`累計営業利益(1ヶ月目から${idx+1}ヶ月目まで) = ${fmt(r.cumProfit)}円`}>{fmt(r.cumProfit)}</td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* === 月次入力ビュー === */}
          {viewMode === "actuals" && (
            <div style={{ display:"flex", flexDirection:"column", gap:"16px" }}>
              <div className="panel">
                <div className="panel-title" style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                  <span>月次入力 — 各月の数値を直接編集</span>
                  <span style={{ display:"flex", gap:"6px", alignItems:"center" }}>
                    <button className={`tab ${actualsSubTab==="basic"?"active":""}`} onClick={() => setActualsSubTab("basic")} style={{ padding:"3px 10px", fontSize:9 }}>基本</button>
                    <button className={`tab ${actualsSubTab==="normal"?"active":""}`} onClick={() => setActualsSubTab("normal")} style={{ padding:"3px 10px", fontSize:9 }}>通常コース k回目別</button>
                    <button className={`tab ${actualsSubTab==="annual"?"active":""}`} onClick={() => setActualsSubTab("annual")} style={{ padding:"3px 10px", fontSize:9 }}>年間コース k回目別</button>
                    <span style={{ width:"12px" }}></span>
                    <button className="tab" onClick={() => {
                      if (window.confirm("すべての月別入力をクリアしますか? デフォルト値に戻ります。")) {
                        setActuals({});
                      }
                    }} style={{ padding:"3px 10px", fontSize:9 }}>全クリア</button>
                  </span>
                </div>
                
                {/* === 基本タブ === */}
                {actualsSubTab === "basic" && (
                  <>
                    <div style={{ padding:"12px 14px", fontSize:"10px", color:"#8a9b8e", lineHeight:1.7, borderBottom:"1px solid #1a2620" }}>
                      各月の<span className="accent">新規件数 / CPO / 売上(税抜) / 固定費</span>を入力。リピート件数の<span className="accent">k回目別</span>編集は隣の「通常コース」「年間コース」タブから。<br/>
                      固定費はLP製作費・ページ製作費などの<span className="accent">スポット費用</span>を入れる箇所(月毎に発生額が違うので一括設定はしない)。<br/>
                      空欄はデフォルト値が使われます。<span style={{color:"#7fb88f"}}>● 実績</span> マークを付けると「確定済み実績」扱いになります。
                    </div>
                    <div style={{ overflowX:"auto", maxHeight:"600px", overflowY:"auto" }}>
                      <table className="dense">
                        <thead style={{ position:"sticky", top:0, background:"#0d1410", zIndex:2 }}>
                          <tr>
                            <th style={{ width:"50px" }}>実績</th>
                            <th style={{ width:"80px" }}>年月</th>
                            <th style={{ width:"100px" }}>新規件数</th>
                            <th style={{ width:"100px" }}>CPO (円)</th>
                            <th style={{ width:"120px" }}>売上 (税抜・円)</th>
                            <th style={{ width:"110px" }}>固定費 (円)</th>
                            <th style={{ width:"80px", textAlign:"right" }}>計算リピ計</th>
                            <th style={{ width:"80px", textAlign:"right" }}>計算粗利</th>
                            <th style={{ width:"80px", textAlign:"right" }}>計算営利</th>
                            <th style={{ width:"40px" }}>消去</th>
                          </tr>
                        </thead>
                        <tbody>
                          {Array.from({ length: MONTHS }, (_, t) => {
                            const a = actuals[t] || {};
                            const r = results[t];
                            const hasAny = a.newCount != null || a.cpo != null || a.revenue != null || a.fixedCost != null || a.cohortN || a.cohortA;
                            const isActual = a.isActual === true;
                            return (
                              <tr key={t} style={{ background: isActual ? "rgba(127,184,143,0.08)" : (hasAny ? "rgba(201,184,138,0.04)" : "transparent") }}>
                                <td style={{ textAlign:"center" }}>
                                  <button onClick={() => {
                                    setActuals(prev => {
                                      const next = { ...prev };
                                      if (!next[t]) next[t] = {};
                                      else next[t] = { ...next[t] };
                                      next[t].isActual = !isActual;
                                      if (!next[t].isActual && Object.keys(next[t]).length === 1) delete next[t];
                                      return next;
                                    });
                                  }} title={isActual?"実績マークを外す":"実績としてマーク"} 
                                    style={{ background:"transparent", border:"none", color: isActual?"#7fb88f":"#3a4a3f", cursor:"pointer", padding:"2px 6px", fontSize:"14px", fontFamily:"inherit" }}>
                                    {isActual ? "●" : "○"}
                                  </button>
                                </td>
                                <td className="accent">{ymLabel(t)}</td>
                                <td><input type="number" placeholder={`${newPerMonth}`} value={a.newCount ?? ""} onChange={e => updateActual(t, "newCount", e.target.value)} style={{ width:"100%", padding:"3px 6px", fontSize:"11px" }} /></td>
                                <td><input type="number" placeholder={`${cpo}`} value={a.cpo ?? ""} onChange={e => updateActual(t, "cpo", e.target.value)} style={{ width:"100%", padding:"3px 6px", fontSize:"11px" }} /></td>
                                <td><input type="number" placeholder={`${r ? r.revenueCalculated : 0}`} value={a.revenue ?? ""} onChange={e => updateActual(t, "revenue", e.target.value)} style={{ width:"100%", padding:"3px 6px", fontSize:"11px" }} /></td>
                                <td><input type="number" placeholder="0" value={a.fixedCost ?? ""} onChange={e => updateActual(t, "fixedCost", e.target.value)} style={{ width:"100%", padding:"3px 6px", fontSize:"11px" }} title="LP製作費・ページ製作費などのスポット費用を入力" /></td>
                                <td className="num ghost" style={{textAlign:"right",fontSize:"10px"}}>{r ? fmt(r.repeatCount) : "—"}</td>
                                <td className="num ghost" style={{textAlign:"right",fontSize:"10px"}}>{r ? fmtJp(r.grossProfit) : "—"}</td>
                                <td className="num" style={{textAlign:"right", fontSize:"10px", color:r&&r.operatingProfit>=0?"#7fb88f":"#c97f7f"}}>{r ? fmtJp(r.operatingProfit) : "—"}</td>
                                <td style={{ textAlign:"center" }}>
                                  {hasAny && <button onClick={() => clearActualMonth(t)} title="この月の入力をクリア" style={{ background:"transparent", border:"1px solid #2a3a30", color:"#c97f7f", cursor:"pointer", padding:"2px 6px", fontSize:"10px", fontFamily:"inherit" }}>×</button>}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </>
                )}

                {/* === 通常コース k回目別タブ === */}
                {actualsSubTab === "normal" && (
                  <CohortInputTable
                    actuals={actuals}
                    results={results}
                    cohortData={cohortN}
                    course="N"
                    courseName="通常コース"
                    courseColor="#3a8554"
                    updateCohort={updateCohort}
                    clearActualMonth={clearActualMonth}
                    ymLabel={ymLabel}
                    setActuals={setActuals}
                  />
                )}

                {/* === 年間コース k回目別タブ === */}
                {actualsSubTab === "annual" && (
                  <CohortInputTable
                    actuals={actuals}
                    results={results}
                    cohortData={cohortA}
                    course="A"
                    courseName="年間コース"
                    courseColor="#c9b88a"
                    updateCohort={updateCohort}
                    clearActualMonth={clearActualMonth}
                    ymLabel={ymLabel}
                    setActuals={setActuals}
                  />
                )}
              </div>

              {/* 実績期間サマリー */}
              {Object.values(actuals).some(a => a.isActual) && (
                <div className="panel">
                  <div className="panel-title">実績期間サマリー</div>
                  <div style={{ padding:"12px 14px" }}>
                    <ActualsSummary actuals={Object.fromEntries(Object.entries(actuals).filter(([_,a]) => a.isActual))} results={results} ymLabel={ymLabel} />
                  </div>
                </div>
              )}
            </div>
          )}

          {/* === 残存分析ビュー === */}
          {viewMode === "retention" && (
            <div style={{ display:"flex", flexDirection:"column", gap:"20px" }}>
              
              {/* LTVホライゾン切替 */}
              <div className="panel">
                <div className="panel-title" style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
                  <span>LTV計算期間</span>
                  <span style={{ display:"flex", gap:"4px" }}>
                    <button className={`tab ${ltvMode==="sales"?"active":""}`} onClick={() => setLtvMode("sales")} style={{padding:"3px 10px", fontSize:9}}>売上LTV</button>
                    <button className={`tab ${ltvMode==="gross"?"active":""}`} onClick={() => setLtvMode("gross")} style={{padding:"3px 10px", fontSize:9}}>粗利LTV</button>
                  </span>
                </div>
                <div style={{ padding:"12px 14px", display:"flex", gap:"8px", alignItems:"center", flexWrap:"wrap" }}>
                  <span style={{ fontSize:"10px", color:"#8a9b8e" }}>新規1人が獲得後、何ヶ月以内に生む{ltvMode==="sales"?"売上":"粗利"}を計算するか:</span>
                  {ltvHorizons.map(({h,l}) => (
                    <button key={h} className={`tab ${ltvHorizon===h?"active":""}`} onClick={() => setLtvHorizon(h)}>
                      {l.replace("LTV","")} ({h}ヶ月)
                    </button>
                  ))}
                </div>
              </div>

              {/* LTV KPI (5ホライゾン比較) */}
              <div style={{ display:"grid", gridTemplateColumns:"repeat(5, 1fr)", gap:"10px" }}>
                {ltvHorizons.map(({h,d,l}) => {
                  const ltvVal = ltvMode==="sales" ? d.ltvSalesBlended : d.ltvGrossBlended;
                  const norm = ltvMode==="sales" ? d.ltvSalesNormal : d.ltvGrossNormal;
                  const ann = ltvMode==="sales" ? d.ltvSalesAnnual : d.ltvGrossAnnual;
                  return (
                    <div key={h} className="panel" style={{ padding:"12px 14px", border: ltvHorizon===h?"1px solid #c9b88a":"1px solid #2a3a30", cursor:"pointer" }} onClick={() => setLtvHorizon(h)}>
                      <div style={{ fontSize:"9px", color:"#6b8970", letterSpacing:"0.2em", textTransform:"uppercase", marginBottom:"6px" }}>{l} ({ltvMode==="sales"?"売上":"粗利"})</div>
                      <div style={{ fontFamily:'"JetBrains Mono", monospace', fontSize:"22px", fontWeight:600, color: ltvVal >= cpo ? "#7fb88f":"#c97f7f", lineHeight:1, fontVariantNumeric:"tabular-nums", letterSpacing:"-0.02em" }}>
                        {fmt(ltvVal)}<span style={{ fontSize:"11px", color:"#6b8970", marginLeft:"3px", fontWeight:400 }}>円</span>
                      </div>
                      <div style={{ fontSize:"9px", color:"#6b8970", marginTop:"6px", lineHeight:1.7 }}>
                        通常 <span className="accent num">{fmt(norm)}</span><br/>
                        年間 <span className="accent num">{fmt(ann)}</span><br/>
                        購入(通常/年間) <span className="num">{d.purchaseCountN.toFixed(1)}/{d.purchaseCountA.toFixed(1)}</span><br/>
                        vs CPO → <span className={ltvVal/cpo>=1?"pos":"neg"}>{(ltvVal/cpo).toFixed(2)}x</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* 残存KPI (月次ベース) */}
              <div style={{ display:"grid", gridTemplateColumns:"repeat(4, 1fr)", gap:"12px" }}>
                <KPI label="初回年間コース割合" value={fmtPct(params.annual_uplift)} sub="新規がいきなり年間で申込む比率" tone="primary" tooltip={`新規申込時点で、いきなり年間コースで申込む割合\n= ${(params.annual_uplift*100).toFixed(1)}%\n\n通常コース新規: 残り ${((1-params.annual_uplift)*100).toFixed(1)}%\n\n※ 通常→年間への途中切替は本モデルでは扱わない`} />
                <KPI label="6ヶ月後 残存(通常)" value={fmtPct(monthlyRetention[6].survN)} sub={`100人 → ${(monthlyRetention[6].survN*100).toFixed(1)}人`} tone="primary" tooltip={`通常コースで初回獲得から6ヶ月後、最後に到達した回での残存率\n= ${(monthlyRetention[6].survN*100).toFixed(2)}%`} />
                <KPI label="12ヶ月後 残存(通常)" value={fmtPct(monthlyRetention[12].survN)} sub={`100人 → ${(monthlyRetention[12].survN*100).toFixed(1)}人`} tone={monthlyRetention[12].survN>0.10?"pos":"neg"} tooltip={`通常コースで12ヶ月継続後の残存率\n通常コースは初回→1ヶ月後に2回目→以降2ヶ月毎\n12ヶ月時点では約 6回目購入相当`} />
                <KPI label="12ヶ月後 残存(年間)" value={fmtPct(monthlyRetention[12].survA)} sub={`100人 → ${(monthlyRetention[12].survA*100).toFixed(1)}人`} tone={monthlyRetention[12].survA>0.30?"pos":"neg"} tooltip={`年間コースで12ヶ月継続後の残存率\n年間コースは3ヶ月毎配送なので、12ヶ月時点では約 4回目相当\n通常より配送間隔が長いぶん継続率が高い傾向`} />
              </div>

              {/* 残存カーブ (月次ベース、通常/年間2本) */}
              <div className="panel">
                <div className="panel-title">残存率カーブ — 経過月数別 (100人スタート)</div>
                <div style={{ padding:"16px 12px 8px 12px", height:"280px" }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={monthlyRetention.map(d => ({ ...d, survN_p: d.survN*100, survA_p: d.survA*100, blended: (d.survN*100*(1-params.annual_uplift)) + (d.survA*100*params.annual_uplift) }))}>
                      <CartesianGrid stroke="#1f2a23" strokeDasharray="2 2" />
                      <XAxis dataKey="t" tick={{ fill:"#6b8970", fontSize:10, fontFamily:"JetBrains Mono, monospace" }} stroke="#2a3a30" tickFormatter={t => `${t}M`} />
                      <YAxis tick={{ fill:"#6b8970", fontSize:10, fontFamily:'"JetBrains Mono", monospace' }} stroke="#2a3a30" tickFormatter={v => `${v.toFixed(0)}%`} domain={[0, 100]} />
                      <Tooltip 
                        contentStyle={{ background:"#0d1410", border:"1px solid #c9b88a", fontSize:11, fontFamily:"inherit" }}
                        labelStyle={{ color:"#c9b88a" }}
                        labelFormatter={t => `経過 ${t}ヶ月後`}
                        formatter={(v, name) => [`${v.toFixed(1)}%`, name]}
                      />
                      <Legend wrapperStyle={{ fontSize:10 }} />
                      <ReferenceLine x={12} stroke="#c9b88a" strokeDasharray="3 3" label={{ value:"1年", fill:"#c9b88a", fontSize:9 }} /><ReferenceLine x={18} stroke="#8a9b8e" strokeDasharray="2 4" label={{ value:"1.5年", fill:"#8a9b8e", fontSize:9 }} />
                      <ReferenceLine x={24} stroke="#c9b88a" strokeDasharray="3 3" label={{ value:"2年", fill:"#c9b88a", fontSize:9 }} />
                      <ReferenceLine y={50} stroke="#4a5a4f" strokeDasharray="3 3" />
                      <ReferenceLine y={10} stroke="#4a5a4f" strokeDasharray="3 3" />
                      <Line type="stepAfter" dataKey="survN_p" name="通常コース" stroke="#3a8554" strokeWidth={2} dot={false} />
                      <Line type="stepAfter" dataKey="survA_p" name="年間コース" stroke="#c9b88a" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="blended" name="加重平均" stroke="#7fb88f" strokeWidth={1.5} strokeDasharray="4 2" dot={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* LTV曲線 */}
              <div className="panel">
                <div className="panel-title">1人あたり累計粗利 (LTV曲線・経過月数別)</div>
                <div style={{ padding:"16px 12px 8px 12px", height:"260px" }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={monthlyRetention.map(d => ({ ...d, ltvBlend: d.grossN*(1-params.annual_uplift) + d.grossA*params.annual_uplift }))}>
                      <CartesianGrid stroke="#1f2a23" strokeDasharray="2 2" />
                      <XAxis dataKey="t" tick={{ fill:"#6b8970", fontSize:10, fontFamily:"JetBrains Mono, monospace" }} stroke="#2a3a30" tickFormatter={t => `${t}M`} />
                      <YAxis tick={{ fill:"#6b8970", fontSize:10, fontFamily:'"JetBrains Mono", monospace' }} stroke="#2a3a30" tickFormatter={v => v>=10000 ? Math.round(v/10000)+"万" : Math.round(v).toLocaleString("ja-JP")} />
                      <Tooltip 
                        contentStyle={{ background:"#0d1410", border:"1px solid #c9b88a", fontSize:11, fontFamily:"inherit" }}
                        labelFormatter={t => `経過 ${t}ヶ月後の累計粗利`}
                        formatter={(v) => fmt(v)+"円/人"}
                      />
                      <Legend wrapperStyle={{ fontSize:10 }} />
                      <ReferenceLine x={12} stroke="#c9b88a" strokeDasharray="3 3" label={{ value:"1年", fill:"#c9b88a", fontSize:9 }} /><ReferenceLine x={18} stroke="#8a9b8e" strokeDasharray="2 4" label={{ value:"1.5年", fill:"#8a9b8e", fontSize:9 }} />
                      <ReferenceLine x={24} stroke="#c9b88a" strokeDasharray="3 3" label={{ value:"2年", fill:"#c9b88a", fontSize:9 }} />
                      <ReferenceLine y={cpo} stroke="#c97f7f" strokeDasharray="3 3" label={{ value:`CPO ${fmt(cpo)}`, fill:"#c97f7f", fontSize:9, position:"insideTopRight" }} />
                      <Line type="monotone" dataKey="grossN" name="通常コースLTV" stroke="#3a8554" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="grossA" name="年間コースLTV" stroke="#c9b88a" strokeWidth={2} dot={false} />
                      <Line type="monotone" dataKey="ltvBlend" name="加重平均LTV" stroke="#7fb88f" strokeWidth={2} strokeDasharray="4 2" dot={false} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* 残存テーブル (月次) */}
              <div className="panel">
                <div className="panel-title">月次残存・LTVテーブル (1人あたり)</div>
                <div style={{ padding:"4px 14px 14px 14px", maxHeight:"500px", overflowY:"auto" }}>
                  <table className="dense">
                    <thead style={{ position:"sticky", top:0, background:"#0d1410" }}>
                      <tr>
                        <th>経過月</th>
                        <th>通常 残存率</th>
                        <th>年間 残存率</th>
                        <th>通常 累計購入回数</th>
                        <th>年間 累計購入回数</th>
                        <th>通常 LTV(粗利)</th>
                        <th>年間 LTV(粗利)</th>
                        <th>加重平均 LTV</th>
                        <th>vs CPO</th>
                      </tr>
                    </thead>
                    <tbody>
                      {monthlyRetention.map((d, i) => {
                        const ltvBlend = d.grossN*(1-params.annual_uplift) + d.grossA*params.annual_uplift;
                        const ltvOverCpo = ltvBlend / cpo;
                        const isMilestone = [6, 12, 18, 24, 36].includes(d.t);
                        return (
                          <tr key={d.t} style={{ background: isMilestone ? "rgba(201,184,138,0.06)" : "transparent" }}>
                            <td className="accent" title={`初回獲得から ${d.t}ヶ月経過`}>{d.t}M{isMilestone&&<span style={{marginLeft:4,color:"#c9b88a",fontSize:9}}>{d.t===6?"半年":d.t===18?"1.5年":d.t/12+"年"}</span>}</td>
                            <td title={`通常コースで${d.t}ヶ月時点、最後に到達した回の残存率\n= ${(d.survN*100).toFixed(2)}%\n通常: 初回 → 1ヶ月後に2回目 → 以降2ヶ月毎`}><RetentionBar pct={d.survN*100}/></td>
                            <td title={`年間コースで${d.t}ヶ月時点の残存率\n= ${(d.survA*100).toFixed(2)}%\n年間: 初回 → 3ヶ月毎`}><RetentionBar pct={d.survA*100}/></td>
                            <td className="ghost" title={`通常コース1人あたり、${d.t}ヶ月内の累計購入回数\n= ${d.avgKN.toFixed(2)}回`}>{d.avgKN.toFixed(2)}</td>
                            <td className="ghost" title={`年間コース1人あたり、${d.t}ヶ月内の累計購入回数\n= ${d.avgKA.toFixed(2)}回`}>{d.avgKA.toFixed(2)}</td>
                            <td title={`通常コース 1人あたり累計粗利\n= Σ(各回の到達確率 × (売価税抜 - 原価 - 配送 - 決済手数))\n= ${fmt(d.grossN)}円`}>{fmt(d.grossN)}</td>
                            <td title={`年間コース 1人あたり累計粗利\n初回は3袋発送(うち1袋無料)、2回目以降3袋\n= ${fmt(d.grossA)}円`}>{fmt(d.grossA)}</td>
                            <td className={ltvOverCpo>=1?"pos":"ghost"} title={`加重平均LTV\n= 通常(${fmt(d.grossN)}) × ${((1-params.annual_uplift)*100).toFixed(0)}% + 年間(${fmt(d.grossA)}) × ${(params.annual_uplift*100).toFixed(0)}%\n= ${fmt(ltvBlend)}円`}>{fmt(ltvBlend)}</td>
                            <td className={ltvOverCpo>=1?"pos":"neg"} title={`LTV / CPO\n= ${fmt(ltvBlend)} / ${fmt(cpo)}\n= ${ltvOverCpo.toFixed(3)}倍`}>{ltvOverCpo.toFixed(2)}x</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* === コホート表ビュー === */}
          {viewMode === "cohort" && (
            <div style={{ display:"flex", flexDirection:"column", gap:"20px" }}>
              <div className="panel" style={{ overflowX:"auto" }}>
                <div className="panel-title">通常コース・コホート (n回目購入者の月別推移)</div>
                <div style={{ padding:"4px 14px 14px 14px", maxHeight:"400px", overflowY:"auto", overflowX:"auto" }}>
                  <table className="dense">
                    <thead style={{ position:"sticky", top:0, background:"#0d1410" }}>
                      <tr>
                        <th>年月</th>
                        {Array.from({length:13}, (_,i)=>i+1).map(k => <th key={k}>{k}回目</th>)}
                        <th>合計</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cohortN.map((row, t) => {
                        const maxVal = Math.max(...row.slice(1, 14));
                        return (
                          <tr key={t}>
                            <td className="accent" title={`${t+1}ヶ月目`}>{ymLabel(t)}</td>
                            {Array.from({length:13}, (_,i)=>i+1).map(k => {
                              const v = row[k];
                              const intensity = maxVal > 0 ? v / maxVal : 0;
                              const bg = v > 0 ? `rgba(58, 133, 84, ${intensity * 0.5})` : "transparent";
                              const lag = k===1?0:k===2?1:2;
                              const tooltip = k === 1 
                                ? `${ymLabel(t)} ${k}回目(新規・通常)\n= ${ymLabel(t)}の月別新規 × (1 - 初回年間コース割合${(params.annual_uplift*100).toFixed(0)}%)\n= ${v}件`
                                : v > 0 
                                  ? `${ymLabel(t)} 通常コース ${k}回目 = ${v}件\n計算: floor(${ymLabel(t-lag)}の${k-1}回目 × リピート率${k===2?(params.r_2*100).toFixed(0):k===3?(params.r_3*100).toFixed(0):k===4?(params.r_4*100).toFixed(0):k===5?(params.r_5*100).toFixed(0):k>=6&&k<=12?(params.r_6*100).toFixed(0):(params.r_7plus*100).toFixed(0)}%)\n配送間隔: ${k===2?"1ヶ月後":"2ヶ月毎"}`
                                  : "0件";
                              return (
                                <td key={k} style={{ background: bg }} className={v>0 ? (k===1?"accent":"") : "ghost"} title={tooltip}>
                                  {v>0 ? fmt(v) : "—"}
                                </td>
                              );
                            })}
                            <td className="pos" title={`${ymLabel(t)} 通常コース合計 = ${row.slice(1).reduce((a,b)=>a+b,0)}件`}>{fmt(row.slice(1).reduce((a,b)=>a+b,0))}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="panel" style={{ overflowX:"auto" }}>
                <div className="panel-title">年間コース・コホート (n回目購入者の月別推移)</div>
                <div style={{ padding:"4px 14px 14px 14px", maxHeight:"400px", overflowY:"auto", overflowX:"auto" }}>
                  <table className="dense">
                    <thead style={{ position:"sticky", top:0, background:"#0d1410" }}>
                      <tr>
                        <th>年月</th>
                        {Array.from({length:13}, (_,i)=>i+1).map(k => <th key={k}>{k}回目</th>)}
                        <th>合計</th>
                      </tr>
                    </thead>
                    <tbody>
                      {cohortA.map((row, t) => {
                        const maxVal = Math.max(...row.slice(1, 14));
                        return (
                          <tr key={t}>
                            <td className="accent" title={`${t+1}ヶ月目`}>{ymLabel(t)}</td>
                            {Array.from({length:13}, (_,i)=>i+1).map(k => {
                              const v = row[k];
                              const intensity = maxVal > 0 ? v / maxVal : 0;
                              const bg = v > 0 ? `rgba(201, 184, 138, ${intensity * 0.5})` : "transparent";
                              const tooltip = k === 1 
                                ? `${ymLabel(t)} ${k}回目(新規・年間)\n= ${ymLabel(t)}の月別新規 × 初回年間コース割合(${(params.annual_uplift*100).toFixed(0)}%)\n= ${v}件`
                                : v > 0 
                                  ? `${ymLabel(t)} 年間コース ${k}回目 = ${v}件\n計算: floor(${ymLabel(t-3)}の${k-1}回目 × 年間リピート率${k===2?(params.ar_2*100).toFixed(0):k===3?(params.ar_3*100).toFixed(0):k===4?(params.ar_4*100).toFixed(0):k===5?(params.ar_5*100).toFixed(0):k>=6&&k<=12?(params.ar_6*100).toFixed(0):(params.ar_7plus*100).toFixed(0)}%)\n配送間隔: 3ヶ月毎`
                                  : "0件";
                              return (
                                <td key={k} style={{ background: bg }} className={v>0 ? (k===1?"accent":"") : "ghost"} title={tooltip}>
                                  {v>0 ? fmt(v) : "—"}
                                </td>
                              );
                            })}
                            <td className="pos" title={`${ymLabel(t)} 年間コース合計 = ${row.slice(1).reduce((a,b)=>a+b,0)}件`}>{fmt(row.slice(1).reduce((a,b)=>a+b,0))}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          <div style={{ fontSize:"9.5px", color:"#4a5a4f", marginTop:"8px", lineHeight:1.6, padding:"8px 4px" }}>
            ※ 配送間隔モデル: 通常コース=初回1袋→1ヶ月後に2回目(2袋)→以降2ヶ月毎、年間コース=初回3袋(1袋無料)→3ヶ月毎(3袋)。
            通常リピート率(R)と年間リピート率(AR)は別系列、新規のうち初回年間コース割合(annual_uplift)分が最初から年間コースで申込む。
            LTV = 1人新規が経過月数内に生む粗利の期待値、加重平均は通常×(1-初回年間割合) + 年間×初回年間割合。
          </div>
        </div>
      </div>
    </div>
  );
}

// ============ 補助コンポーネント ============
function KPI({ label, value, sub, tone, tooltip, unit }) {
  const color = tone==="pos" ? "#7fb88f" : tone==="neg" ? "#c97f7f" : "#c9b88a";
  return (
    <div className="panel" data-tooltip={tooltip} style={{ padding:"12px 14px", cursor: tooltip ? "help" : "default" }}>
      <div style={{ fontSize:"9px", color:"#6b8970", letterSpacing:"0.2em", textTransform:"uppercase", marginBottom:"6px" }}>{label}</div>
      <div style={{ fontFamily:'"JetBrains Mono", monospace', fontSize:"22px", fontWeight:600, color, lineHeight:1, fontVariantNumeric:"tabular-nums", letterSpacing:"-0.02em" }}>
        {value}
        {unit && <span style={{ fontSize:"11px", color:"#6b8970", marginLeft:"3px", fontWeight:400 }}>{unit}</span>}
      </div>
      <div style={{ fontSize:"9.5px", color:"#4a5a4f", marginTop:"4px" }}>{sub}</div>
    </div>
  );
}

function SliderInput({ label, value, onChange, min, max, step, unit, small, disabled }) {
  // 表示整形: stepが粗い(>=10000)時のみ「万」表記、それ以外は完全な数値で表示して刻みが見えるように
  let display;
  if (typeof value === "number") {
    if (unit === "円" && step >= 10000 && Math.abs(value) >= 10000) {
      display = fmtJp(value);
    } else if (Number.isInteger(value)) {
      display = value.toLocaleString();
    } else {
      display = value.toFixed(1);
    }
  } else {
    display = value;
  }
  return (
    <div style={{ opacity: disabled ? 0.5 : 1 }}>
      <div style={{ display:"flex", justifyContent:"space-between", fontSize:"10px", color:"#8a9b8e", marginBottom:"3px" }}>
        <span>{label}</span>
        <span className="accent num">{display}{unit}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e => onChange(parseFloat(e.target.value))} style={{ width:"100%" }} disabled={disabled} />
    </div>
  );
}

function Field({ label, v, onC }) {
  return (
    <div>
      <div style={{ fontSize:"9.5px", color:"#8a9b8e", marginBottom:"3px" }}>{label}</div>
      <input type="number" value={v} onChange={e => onC(parseFloat(e.target.value) || 0)} />
    </div>
  );
}

function CohortInputTable({ actuals, results, cohortData, course, courseName, courseColor, updateCohort, clearActualMonth, ymLabel, setActuals }) {
  // 2~24回目までの列
  const ks = Array.from({ length: 23 }, (_, i) => i + 2); // [2, 3, ..., 24]
  const cohortKey = course === "N" ? "cohortN" : "cohortA";
  
  return (
    <>
      <div style={{ padding:"12px 14px", fontSize:"10px", color:"#8a9b8e", lineHeight:1.7, borderBottom:"1px solid #1a2620" }}>
        <span style={{color: courseColor, fontWeight:600}}>{courseName}</span> の各月、<span className="accent">2回目〜24回目</span>のリピート件数を個別に入力できます。<br/>
        空欄はシミュレーション計算値が使われます (薄い数字でプレースホルダ表示)。<br/>
        実績入力した月以降は、その値からコホート計算が連鎖するので未来予測に反映されます。
      </div>
      <div style={{ overflowX:"auto", overflowY:"auto", maxHeight:"600px" }}>
        <table className="dense" style={{ minWidth:"2400px" }}>
          <thead style={{ position:"sticky", top:0, background:"#0d1410", zIndex:3 }}>
            <tr>
              <th style={{ position:"sticky", left:0, background:"#0d1410", zIndex:4, width:"50px" }}>実績</th>
              <th style={{ position:"sticky", left:50, background:"#0d1410", zIndex:4, width:"80px" }}>年月</th>
              {ks.map(k => <th key={k} style={{ width:"80px", color: courseColor }}>{k}回目</th>)}
              <th style={{ width:"80px" }}>リピ計</th>
              <th style={{ width:"40px" }}>消去</th>
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: cohortData.length }, (_, t) => {
              const a = actuals[t] || {};
              const aCohort = a[cohortKey] || {};
              const isActual = a.isActual === true;
              const hasAny = a.newCount != null || a.cpo != null || a.revenue != null || a.cohortN || a.cohortA;
              const hasCohortInput = Object.keys(aCohort).length > 0;
              const totalRepeat = ks.reduce((s, k) => s + (cohortData[t]?.[k] || 0), 0);
              return (
                <tr key={t} style={{ background: isActual ? "rgba(127,184,143,0.08)" : (hasCohortInput ? "rgba(201,184,138,0.04)" : "transparent") }}>
                  <td style={{ position:"sticky", left:0, background: isActual ? "rgba(20,40,28,0.95)" : "rgba(13,20,16,0.95)", textAlign:"center" }}>
                    <button onClick={() => {
                      setActuals(prev => {
                        const next = { ...prev };
                        if (!next[t]) next[t] = {};
                        else next[t] = { ...next[t] };
                        next[t].isActual = !isActual;
                        if (!next[t].isActual && Object.keys(next[t]).length === 1) delete next[t];
                        return next;
                      });
                    }} title={isActual?"実績マークを外す":"実績としてマーク"}
                      style={{ background:"transparent", border:"none", color: isActual?"#7fb88f":"#3a4a3f", cursor:"pointer", padding:"2px 6px", fontSize:"14px", fontFamily:"inherit" }}>
                      {isActual ? "●" : "○"}
                    </button>
                  </td>
                  <td className="accent" style={{ position:"sticky", left:50, background: isActual ? "rgba(20,40,28,0.95)" : "rgba(13,20,16,0.95)" }}>{ymLabel(t)}</td>
                  {ks.map(k => {
                    const calcVal = Math.round(cohortData[t]?.[k] || 0);
                    const userVal = aCohort[k];
                    return (
                      <td key={k} style={{ padding:"2px 4px" }}>
                        <input type="number" 
                          placeholder={`${calcVal}`}
                          value={userVal ?? ""} 
                          onChange={e => updateCohort(t, course, k, e.target.value)} 
                          style={{ width:"100%", padding:"3px 4px", fontSize:"10px", color: userVal != null ? courseColor : undefined }}
                          title={`${ymLabel(t)} ${courseName} ${k}回目\nシミュ計算値: ${calcVal}件\n入力値: ${userVal ?? "(なし)"}`} />
                      </td>
                    );
                  })}
                  <td className="num accent" style={{ textAlign:"right", fontSize:"10px" }}>{totalRepeat}</td>
                  <td style={{ textAlign:"center" }}>
                    {hasAny && <button onClick={() => clearActualMonth(t)} title="この月のすべての入力をクリア" style={{ background:"transparent", border:"1px solid #2a3a30", color:"#c97f7f", cursor:"pointer", padding:"2px 6px", fontSize:"10px", fontFamily:"inherit" }}>×</button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </>
  );
}

function ActualsSummary({ actuals, results, ymLabel }) {
  const months = Object.keys(actuals).map(Number).sort((a,b) => a-b);
  if (months.length === 0) return null;
  
  // 実績期間集計
  const actualSums = months.reduce((acc, t) => {
    const r = results[t];
    if (!r) return acc;
    acc.count++;
    acc.revenue += r.revenue;
    acc.adCost += r.adCost;
    acc.opProfit += r.operatingProfit;
    acc.newCount += r.newCount;
    return acc;
  }, { count:0, revenue:0, adCost:0, opProfit:0, newCount:0 });
  
  return (
    <div style={{ display:"grid", gridTemplateColumns:"repeat(5, 1fr)", gap:"12px" }}>
      <div style={{ padding:"10px 12px", border:"1px solid #2a3a30", background:"rgba(127,184,143,0.06)" }}>
        <div style={{ fontSize:"9px", color:"#6b8970", letterSpacing:"0.15em", textTransform:"uppercase", marginBottom:"4px" }}>実績期間</div>
        <div className="num" style={{ fontSize:"16px", color:"#7fb88f", fontWeight:600 }}>{actualSums.count}ヶ月</div>
        <div style={{ fontSize:"9px", color:"#6b8970", marginTop:"4px" }}>{ymLabel(months[0])} 〜 {ymLabel(months[months.length-1])}</div>
      </div>
      <div style={{ padding:"10px 12px", border:"1px solid #2a3a30" }}>
        <div style={{ fontSize:"9px", color:"#6b8970", letterSpacing:"0.15em", textTransform:"uppercase", marginBottom:"4px" }}>実績累計売上</div>
        <div className="num" style={{ fontSize:"16px", color:"#c9b88a", fontWeight:600 }}>{(actualSums.revenue/10000).toFixed(0)}<span style={{fontSize:"10px",color:"#6b8970",fontWeight:400,marginLeft:3}}>万円</span></div>
      </div>
      <div style={{ padding:"10px 12px", border:"1px solid #2a3a30" }}>
        <div style={{ fontSize:"9px", color:"#6b8970", letterSpacing:"0.15em", textTransform:"uppercase", marginBottom:"4px" }}>実績累計広告費</div>
        <div className="num" style={{ fontSize:"16px", color:"#c9b88a", fontWeight:600 }}>{(actualSums.adCost/10000).toFixed(0)}<span style={{fontSize:"10px",color:"#6b8970",fontWeight:400,marginLeft:3}}>万円</span></div>
      </div>
      <div style={{ padding:"10px 12px", border:"1px solid #2a3a30" }}>
        <div style={{ fontSize:"9px", color:"#6b8970", letterSpacing:"0.15em", textTransform:"uppercase", marginBottom:"4px" }}>実績累計営業利益</div>
        <div className="num" style={{ fontSize:"16px", color:actualSums.opProfit>=0?"#7fb88f":"#c97f7f", fontWeight:600 }}>{(actualSums.opProfit/10000).toFixed(0)}<span style={{fontSize:"10px",color:"#6b8970",fontWeight:400,marginLeft:3}}>万円</span></div>
      </div>
      <div style={{ padding:"10px 12px", border:"1px solid #2a3a30" }}>
        <div style={{ fontSize:"9px", color:"#6b8970", letterSpacing:"0.15em", textTransform:"uppercase", marginBottom:"4px" }}>平均実績CPO</div>
        <div className="num" style={{ fontSize:"16px", color:"#c9b88a", fontWeight:600 }}>{actualSums.newCount>0?Math.round(actualSums.adCost/actualSums.newCount).toLocaleString():"—"}<span style={{fontSize:"10px",color:"#6b8970",fontWeight:400,marginLeft:3}}>円</span></div>
      </div>
    </div>
  );
}

function RetentionBar({ pct }) {
  return (
    <div style={{ display:"flex", alignItems:"center", gap:"6px", justifyContent:"flex-end" }}>
      <div style={{ width:"80px", height:"8px", background:"rgba(42,58,48,0.5)", position:"relative", overflow:"hidden" }}>
        <div style={{ 
          position:"absolute", 
          left:0, top:0, bottom:0, 
          width: `${Math.min(pct, 100)}%`, 
          background: pct >= 50 ? "#7fb88f" : pct >= 20 ? "#c9b88a" : "#c97f7f",
          transition: "width 0.3s"
        }} />
      </div>
      <span className="num" style={{ fontSize:"10px", minWidth:"38px", color: pct >= 50 ? "#7fb88f" : pct >= 20 ? "#c9b88a" : "#c97f7f" }}>{pct.toFixed(1)}%</span>
    </div>
  );
}
