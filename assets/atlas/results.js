// National findings and chart totals only. No city identifiers or flow records.
window.atlasResults={
  "findings": [
    {
      "tab": "City rank",
      "zh": "城市位序",
      "cn": "城市位序稳定，伙伴构成也稳定吗？",
      "en": "How much changed beneath stable city ranks?",
      "text": "Across 9,240 comparable city pairs, the rank correlation of 366 cities was 0.986 between 2019 and 2026. The national share of links under 200 km rose by 1.43 percentage points. Changes in cities’ own partner mixes contributed +1.79 points, offset by −0.36 points from shifts in city weights.",
      "note": "2019 至 2026 年各取 6 月 1 日至 10 月 29 日。9,240 对持续可比的实驾联系中，366 城首尾两期的位序秩相关为 0.986。全国不足 200 公里的近邻份额上升 1.43 个百分点，其中城市自身的伙伴构成变化贡献 1.79 个百分点，城市权重变化抵消 0.36 个百分点。"
    },
    {
      "tab": "Regions",
      "zh": "联系区",
      "cn": "汇总到联系区后，哪些变化仍然可见？",
      "en": "Which shifts remain visible across regions?",
      "text": "Grouping both ends of each link into the same 55 regions preserved 70.49% of the change in destinations around Spring Festival and 41.42% from June to October. Opposing shifts inside a region can cancel each other. Across 28 windows in 2020–2026 we compared the same 348 origins and 12,063 directed links.",
      "note": "以 2019 年的 55 个联系区为准，合并起点与终点后，春节前后的流向重配保留了 70.49%，六月至十月保留了 41.42%。区内相反的变化会彼此抵消。2020—2026 年共 28 个窗口，固定 348 座出发城市和 12,063 条有向联系。"
    },
    {
      "tab": "Direction",
      "zh": "流向变化",
      "cn": "十对城市能解释全部周内变化吗？",
      "en": "Do ten city pairs explain the weekly pattern?",
      "text": "Ten pairs selected in 2022–2023 accounted for an average of 51.17% of the squared Saturday-to-Sunday change in normalized direction across 6,940 comparable pairs in 2024–2025. After removing those ten, the pattern on 55 of 56 ordinary Sundays still resembled the previous Sunday more than the preceding Saturday.",
      "note": "在 2022 至 2023 年选定十对城市。2024 至 2025 年的 6,940 对可比联系中，这十对在 56 个普通周日对归一化流向变化平方和的贡献平均为 51.17%。剔除后仍有 55 个周日的格局更接近上周日。这是整体流向比较，不能据此推断个人出行动机。"
    },
    {
      "tab": "Holidays",
      "zh": "节假日",
      "cn": "假期最后一天，跨省净流如何变化？",
      "en": "What changes on the last day of a holiday?",
      "text": "For the same 3,025 interprovincial pairs among 310 cities, the gradient share fell and the curl share rose from the penultimate to the final day in all 15 holiday periods in 2022–2026. The comparison concerns the composition of net flows. It cannot establish why people travelled.",
      "note": "2022—2026 年，在 310 城之间相同的 3,025 对跨省联系中，春节、五一和国庆共 15 次连休，从倒数第二天到末日，净差平方和中梯度流占比均下降，旋度流占比均上升。分量的占比和长度须分别看待，不能据此判断个体出行动机。"
    }
  ],
  "regions": [
    {
      "partner": 77.07,
      "retention": 70.49,
      "overlap": 86.62,
      "byYear": [
        65.96,
        70.21,
        70.57,
        72.7,
        72.16,
        71.76,
        72.05
      ]
    },
    {
      "partner": 52.46,
      "retention": 41.42,
      "overlap": 37.56,
      "byYear": [
        37.04,
        46.53,
        47.54,
        35.99,
        38.06,
        34.78,
        36.53
      ]
    }
  ],
  "holiday": [
    {
      "zh": "春节",
      "en": "Spring Festival",
      "before": 57.01,
      "after": 51.3,
      "curl": 5.74,
      "delta": -5.71
    },
    {
      "zh": "五一",
      "en": "Labour Day",
      "before": 38.12,
      "after": 35.68,
      "curl": 2.54,
      "delta": -2.44
    },
    {
      "zh": "国庆",
      "en": "National Day",
      "before": 45.43,
      "after": 36.8,
      "curl": 8.67,
      "delta": -8.63
    }
  ]
};
