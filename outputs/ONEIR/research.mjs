const sources = [
  [
    "Our dreams, our selves",
    2020,
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC7481704/",
    "The continuity hypothesis proposes links between daily experiences and dream content. Group findings cannot explain an individual dream.",
    "context",
  ],
  [
    "The Dreamland",
    2020,
    "https://pubmed.ncbi.nlm.nih.gov/33178086/",
    "Structured diaries provide comparable descriptions of remembered experiences. ONEIR uses its own questions and has not been validated.",
    "always",
  ],
  [
    "The functional role of dreaming in emotional processes",
    2019,
    "https://pubmed.ncbi.nlm.nih.gov/30930809/",
    "The role of dreaming in processing emotion remains under study. An emotion label alone cannot establish a function.",
    "during",
  ],
  [
    "The cognitive neuroscience of lucid dreaming",
    2019,
    "https://pmc.ncbi.nlm.nih.gov/articles/PMC6451677/",
    "Lucidity concerns awareness of dreaming. Control over events can vary.",
    "lucid",
  ],
  [
    "Lucid dreaming therapy and nightmares · systematic review",
    2023,
    "https://pubmed.ncbi.nlm.nih.gov/37005191/",
    "Research on nightmares and lucidity has methodological limitations. A diary entry cannot establish a disorder or suggest treatment.",
    "nightmare",
  ],
  [
    "UCSC · The Quantitative Study of Dreams",
    null,
    "https://dreams.ucsc.edu/",
    "Hall–Van de Castle coding distinguishes characters and interactions. Automated matches here are informal suggestions.",
    "people",
  ],
  [
    "DreamBank",
    null,
    "https://www.dreambank.net/",
    "Published series illustrate comparisons across reports. Other people’s records are not personal baselines.",
    "themes",
  ],
  [
    "A diary study of dream recall · IJoDR",
    2020,
    "https://journals.ub.uni-heidelberg.de/index.php/IJoDR/article/view/70982",
    "Diary recall is self-reported. Missing dates cannot distinguish forgotten dreams from missed entries.",
    "clarity",
  ],
];
export function retrieve(d) {
  return sources
    .filter((r) => r[4] === "always" || (d[r[4]] && d[r[4]] !== "No"))
    .map(([title, year, url, note, reason]) => ({
      title,
      year,
      url,
      note,
      reason,
      version: 1,
    }));
}
