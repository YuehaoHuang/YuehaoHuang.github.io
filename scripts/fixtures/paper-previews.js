export function paperPreviewFixtures() {
  const figure = "assets/test-figure.png";
  const narrative = {
    takeaway: "A research question", intro: "An introduction.",
    headline: "How it works", method: "A description of the method.",
    figure, figureCaption: "Method overview", steps: [{ title: "Step", text: "An explanation." }],
  };
  const results = {
    ...narrative, highlight: "0.8", highlightLabel: "Score", highlightContext: "Test set",
    resultTitle: "Evaluation", resultNote: "Held-out results.", footnote: "One run.",
    source: "https://example.org/paper", sourceLabel: "Paper",
  };
  const previews = {
    narrative: {
      ...narrative, template: "narrative", abstractExpanded: true, blendFigureBackground: false,
      labels: { idea: "Research question", abstract: "Paper summary" },
    },
    comparison: {
      ...results, template: "comparison",
      rows: [{ label: "Test set", value: "0.8", reference: "0.6", referenceLabel: "Baseline" }],
    },
    budget: {
      ...results, template: "budget",
      rows: [{ label: "10%", value: "0.8", secondary: "0.7" }],
      ablationRows: [{ label: "Ablation", value: "0.6" }],
    },
    challenge: {
      ...results, template: "challenge",
      rows: [{ label: "Entry", value: "80%", rank: "1" }],
      ablationRows: [{ label: "Group", value: "70%" }],
    },
  };
  const papers = ["basic", ...Object.keys(previews)].map(id => ({
    id, title: `Example ${id} paper`, abstract: "A test abstract.", image: figure,
    authors: [{ text: "Test Author" }], venue: "Test venue", tags: ["Test topic"],
    link: "https://example.org/paper", citation: "Test Author. Example paper.",
  }));
  return { papers, previews };
}
