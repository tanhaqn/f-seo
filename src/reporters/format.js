export function formatAuditText(targetInfo, parsed, scored) {
  const lines = [];
  const modeLabel =
    targetInfo.mode === 'remote'
      ? `HTTP ${targetInfo.status} (${targetInfo.ttfbMs}ms TTFB)`
      : 'local file';

  lines.push(`f-seo audit  ${targetInfo.target}`);
  lines.push(`Status: ${modeLabel}  |  Score: ${scored.totalScore}/100 (${scored.grade})`);
  lines.push(
    `Summary: ${scored.counts.p0} critical (P0), ${scored.counts.p1} high (P1), ${scored.counts.p2} medium (P2), ${scored.counts.pass} passed`
  );
  lines.push('');
  lines.push('Pillars:');
  for (const p of Object.values(scored.pillars)) {
    lines.push(`  ${p.label.padEnd(32)} ${String(p.score).padStart(4)}/${p.max}  (${p.pct}%)`);
  }

  lines.push('');
  lines.push(
    `Metrics: ${parsed.content.wordCount} words (~${parsed.content.cleanTokens} tokens, ${parsed.content.textToHtmlRatio}% text/HTML) | H1:${parsed.content.h1Count} H2:${parsed.content.h2Count} | Answer-first:${parsed.content.answerFirstCount} | Tables:${parsed.content.tablesCount} | JSON-LD:[${parsed.schema.types.join(', ') || 'none'}]`
  );

  const actionable = scored.findings.filter((f) => f.severity !== 'PASS');
  if (actionable.length > 0) {
    lines.push('');
    lines.push('Findings:');
    for (const item of actionable) {
      lines.push(`  [${item.severity}] (${item.pillar}) ${item.title}`);
      lines.push(`       ${item.detail}`);
      if (item.fix) lines.push(`       Fix: ${item.fix}`);
    }
  } else {
    lines.push('');
    lines.push('All checks passed.');
  }

  return lines.join('\n');
}

export function formatAuditMarkdown(targetInfo, parsed, scored) {
  const actionable = scored.findings.filter((f) => f.severity !== 'PASS');
  const passed = scored.findings.filter((f) => f.severity === 'PASS');

  const pillarTable = Object.values(scored.pillars)
    .map((p) => `| ${p.label} | ${p.score} / ${p.max} | ${p.pct}% |`)
    .join('\n');

  const findingsMd = actionable
    .map(
      (f) =>
        `### [${f.severity}] (${f.pillar}) ${f.title}\n- **Detail:** ${f.detail}\n- **Recommendation:** ${f.fix}`
    )
    .join('\n\n');

  const passedMd = passed.map((p) => `- **${p.pillar} — ${p.title}:** ${p.detail}`).join('\n');

  return `# SEO & GEO Audit Report

- **Target:** \`${targetInfo.target}\`
- **Score:** **${scored.totalScore}/100 (${scored.grade})**
- **Breakdown:** ${scored.counts.p0} P0 · ${scored.counts.p1} P1 · ${scored.counts.p2} P2 · ${scored.counts.pass} Passed

## Pillar Scores

| Pillar | Score | Percentage |
| :--- | :---: | :---: |
${pillarTable}

## Extracted Telemetry

- **Static Body Copy:** ${parsed.content.wordCount} words (~${parsed.content.cleanTokens} tokens, ${parsed.content.textToHtmlRatio}% text/HTML ratio)
- **Headings:** H1: ${parsed.content.h1Count}, H2: ${parsed.content.h2Count}, Question headings: ${parsed.content.questionHeadingsCount}, Answer-first sections: ${parsed.content.answerFirstCount}
- **Structured Elements:** ${parsed.content.tablesCount} table(s), ${parsed.content.listsCount} list(s)
- **JSON-LD Types:** ${parsed.schema.types.length ? parsed.schema.types.map((t) => `\`${t}\``).join(', ') : 'None'}

## Actionable Findings

${findingsMd || '_No issues detected._'}

## Passed Checks

${passedMd || '_None._'}
`;
}

export function formatCrawlText(result) {
  const lines = [];
  const { issues } = result;
  lines.push(`f-seo crawl  ${result.target}`);
  lines.push(
    `Pages crawled: ${result.pagesCrawled}  |  Avg page score: ${result.averagePageScore}/100  |  Site health: ${result.siteHealthScore}/100`
  );
  lines.push('');
  lines.push('Graph Diagnostics:');
  lines.push(`  Broken internal links     : ${issues.brokenLinks.length}`);
  lines.push(`  Internal redirect chains  : ${issues.redirectChains.length}`);
  lines.push(`  Duplicate <title> groups  : ${issues.duplicateTitles.length}`);
  lines.push(`  Duplicate meta desc groups: ${issues.duplicateDescriptions.length}`);
  lines.push(`  H1 cannibalization groups : ${issues.h1Cannibalization.length}`);
  lines.push(`  Orphan pages (0 inbound)  : ${issues.orphanPages.length}`);
  lines.push(`  Deep pages (depth > 3)    : ${issues.deepPages.length}`);
  lines.push(`  Near-duplicate pairs      : ${issues.nearDuplicates.length}`);
  lines.push('');
  lines.push('Pages:');
  for (const p of result.pages) {
    const d = p.depth === null ? 'orphan' : `d=${p.depth}`;
    lines.push(
      `  ${String(p.score).padStart(3)}/100 (${p.grade.padEnd(2)})  [${d.padEnd(6)} in:${String(p.inboundLinks).padStart(2)}]  ${p.url}`
    );
  }

  if (issues.brokenLinks.length > 0) {
    lines.push('');
    lines.push('Broken Links:');
    for (const b of issues.brokenLinks.slice(0, 15)) {
      lines.push(`  [P0] ${b.from} -> ${b.to} (${b.status})`);
    }
  }
  if (issues.orphanPages.length > 0) {
    lines.push('');
    lines.push('Orphan Pages:');
    for (const url of issues.orphanPages.slice(0, 15)) {
      lines.push(`  [P1] ${url}`);
    }
  }
  if (issues.h1Cannibalization.length > 0) {
    lines.push('');
    lines.push('H1 Cannibalization:');
    for (const group of issues.h1Cannibalization.slice(0, 10)) {
      lines.push(`  [P1] "${group.value}" -> ${group.urls.join(', ')}`);
    }
  }
  if (issues.nearDuplicates.length > 0) {
    lines.push('');
    lines.push('Near-Duplicate Content (<60% unique 4-grams):');
    for (const pair of issues.nearDuplicates.slice(0, 10)) {
      lines.push(`  [P1] ${pair.pageA} <-> ${pair.pageB} (${pair.similarityPct}% overlap)`);
    }
  }

  return lines.join('\n');
}
