#!/usr/bin/env node
/**
 * Intake audit workbook generator.
 *
 * Takes the intake question bank and emits a discovery workbook for one
 * engagement: the pre-read request, the session plan, the interview modules,
 * the opportunity classification, the depth gates, and a sizing worksheet.
 * Markdown out.
 *
 * The workbook sits one step before scaffold.js. A pattern workbook assumes the
 * flow is already chosen. This one finds the flows. Every question names the
 * manifest field its answer belongs in, so a finished intake is a drafted
 * manifest.
 *
 *   node fde-hub/tools/intake.js --list
 *   node fde-hub/tools/intake.js --modules merger,scheduling,estimating,books
 *   node fde-hub/tools/intake.js --modules merger --areas 2 --out workbook.md
 *   node fde-hub/tools/intake.js --check
 *
 * Client names and answers belong in the output file, kept outside this
 * repository. The repository is public.
 *
 * Zero dependencies, to match the rest of this repository.
 */

const fs = require('fs');
const path = require('path');

const BANK = path.join(__dirname, '..', 'intake', 'intake.bank.json');
const SCHEMA = path.join(__dirname, '..', 'spec', 'deployment-manifest.schema.json');

function parseArgs(argv) {
  const args = { modules: [], areas: null, out: null, list: false, check: false, bank: BANK };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--list') args.list = true;
    else if (a === '--check') args.check = true;
    else if (a === '--modules') args.modules = (argv[++i] || '').split(',').map((s) => s.trim()).filter(Boolean);
    else if (a === '--areas') args.areas = Number(argv[++i]);
    else if (a === '--out') args.out = argv[++i];
    else if (a === '--bank') args.bank = argv[++i];
    else fail(`unknown argument: ${a}`);
  }
  return args;
}

function fail(msg) {
  console.error(`intake: ${msg}`);
  process.exit(1);
}

/** Every record_in must start at a real top-level manifest section. */
function checkBank(bank) {
  const schema = JSON.parse(fs.readFileSync(SCHEMA, 'utf8'));
  const sections = new Set(Object.keys(schema.properties));
  const sessions = new Set(bank.sessions.map((s) => s.id));
  const problems = [];
  const seen = new Set();
  for (const m of bank.modules) {
    if (seen.has(m.id)) problems.push(`duplicate module id: ${m.id}`);
    seen.add(m.id);
    if (!sessions.has(m.session)) problems.push(`${m.id}: unknown session "${m.session}"`);
    if (!m.core && !m.when) problems.push(`${m.id}: optional module needs a "when"`);
    if (!m.done_when || !m.done_when.length) problems.push(`${m.id}: no done_when, so no way to know the digging is finished`);
    m.questions.forEach((q, i) => {
      for (const key of ['ask', 'why', 'dig', 'record_in']) {
        if (!q[key]) problems.push(`${m.id} question ${i + 1}: missing ${key}`);
      }
      const roots = (q.record_in || '').split(/, and | and |, /).map((part) => part.trim().split(/[.\[ ]/)[0]);
      for (const r of roots) {
        if (r && !sections.has(r)) problems.push(`${m.id} question ${i + 1}: record_in root "${r}" is no manifest section`);
      }
    });
  }
  return [...new Set(problems)];
}

function cell(s) {
  return String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
}

function render(bank, picked, areas) {
  const out = [];
  const p = (s = '') => out.push(s);
  const optional = picked.filter((m) => !m.core);

  p('# Intake audit workbook');
  p();
  p(`Question bank ${bank.intake_version} · Maturity: **${bank.maturity}**. ${bank.maturity_note}`);
  p();
  p(`Modules: ${picked.map((m) => m.id).join(', ')}`);
  p();
  p('> Keep the filled copy outside any public repository. It will hold a real client\'s details.');
  p();
  p('## How to use this');
  p();
  p('1. Send the pre-read request. Read what comes back before any meeting.');
  p('2. Run the sessions in order. Ask each question, then ask its dig line when the answer is general.');
  p('3. Write each answer straight into the manifest field named in the last column.');
  p('4. Stop an area when its "done when" list is true. Stop the audit when the depth gates are true.');
  p('5. Classify every opportunity at the readout and recommend the smallest sufficient next step.');
  p();

  p('## Session plan');
  p();
  p('| Session | Length | With | Purpose | Modules |');
  p('| --- | --- | --- | --- | --- |');
  for (const s of bank.sessions) {
    const mods = picked.filter((m) => m.session === s.id).map((m) => m.title).join('; ') || '';
    p(`| ${cell(s.title)} | ${cell(s.length)} | ${cell(s.with)} | ${cell(s.purpose)} | ${cell(mods)} |`);
  }
  p();

  p('## Pre-read request');
  p();
  p('Ask for these before the first session. Real artifacts only. A missing artifact is itself an answer, so record it.');
  p();
  for (const m of picked) {
    for (const e of m.evidence || []) p(`- [ ] ${e} *(${m.title})*`);
  }
  p();

  let n = 0;
  for (const m of picked) {
    n += 1;
    p(`## ${n} · ${m.title}${m.core ? '' : ' (optional module)'}`);
    p();
    if (m.when) {
      p(`*Use when:* ${m.when}`);
      p();
    }
    p('| Ask | Why it matters | If the answer is vague | Record it in |');
    p('| --- | --- | --- | --- |');
    for (const q of m.questions) {
      p(`| ${cell(q.ask)} | ${cell(q.why)} | ${cell(q.dig)} | \`${cell(q.record_in)}\` |`);
    }
    p();
    p('**Done when:**');
    p();
    for (const d of m.done_when) p(`- [ ] ${d}`);
    p();
    p('**Notes and open questions:**');
    p();
    p('- ');
    p();
  }

  p('## Opportunities');
  p();
  p(bank.classification.intro);
  p();
  p('| Class | Fits when |');
  p('| --- | --- |');
  for (const c of bank.classification.classes) p(`| ${cell(c.class)} | ${cell(c.fits_when)} |`);
  p();
  p('Rank three to five. Monthly value is items per month times minutes saved per item times loaded hourly cost, plus error and delay cost you can show from records.');
  p();
  p('| Opportunity | Area | Class | Monthly value and arithmetic | Feasibility | Risk | Data readiness | Owner | Acceptance test |');
  p('| --- | --- | --- | --- | --- | --- | --- | --- | --- |');
  for (let i = 0; i < 5; i++) p('| | | | | | | | | |');
  p();

  p('## Cost of ownership');
  p();
  p('Fill one row per ranked opportunity before the readout. The client is buying a running system, so the quote has to show what it costs to keep running.');
  p();
  p('| Opportunity | One-time build | Model usage per month | Hosting and database per month | New or changed subscriptions per month | Care per month | Owner hours per month | Months to pay back |');
  p('| --- | --- | --- | --- | --- | --- | --- | --- |');
  for (let i = 0; i < 5; i++) p('| | | | | | | | |');
  p();
  p('Rules for every figure in the table:');
  p();
  p('- [ ] **Show the arithmetic.** Model usage is items per month times calls per item times cost per call, taken from the counts gathered in the walkthroughs.');
  p('- [ ] **Give a low and a high.** State the volume each one assumes, and what would push the cost above the high figure.');
  p('- [ ] **Name who is billed.** Third-party usage runs in accounts the client owns, on the client\'s card.');
  p('- [ ] **Subtract what gets retired.** List each subscription the plan removes and its monthly cost.');
  p('- [ ] **Count the owner\'s time.** Review queues and approvals take hours from a named person each month.');
  p('- [ ] **State the cost of doing nothing.** Use the monthly value figure from the opportunities table.');
  p('- [ ] **Mark estimates as estimates.** A figure with no measured volume behind it is labeled as a guess until a shadow run replaces it.');
  p();
  p('## Depth gates');
  p();
  p('The audit has gone deep enough when all of these are true. Any gate left open goes into the findings as a stated gap.');
  p();
  for (const g of bank.depth_gates) p(`- [ ] ${g}`);
  p();

  p('## Sizing worksheet');
  p();
  p('Fill this in before quoting the audit. It is an effort estimate and four price checks.');
  p();
  const a = Number.isFinite(areas) && areas > 0 ? areas : null;
  const ops = optional.some((m) => m.id === 'merger') ? 2 : 1;
  p('| Input | Value |');
  p('| --- | --- |');
  p(`| Business areas in scope | ${a ?? ''} |`);
  p(`| Operations to walk separately | ${ops} |`);
  p('| People to interview | |');
  p('| Systems to inventory | |');
  p();
  p('| Work | Rule of thumb | Hours |');
  p('| --- | --- | --- |');
  p('| Pre-read review | 1 hour per area per operation | ' + (a ? a * ops : '') + ' |');
  p('| Framing session and prep | 2 hours | 2 |');
  p('| Walkthroughs | 1.5 hours per area per operation, plus equal time writing up | ' + (a ? a * ops * 3 : '') + ' |');
  p('| Systems and data review | 0.5 hours per system, 2 hours minimum | |');
  p('| Synthesis: ranking, draft manifest, acceptance test, quote | 2 hours per area, 4 hours minimum | ' + (a ? Math.max(4, a * 2) : '') + ' |');
  p('| Readout and follow-up | 2 hours | 2 |');
  p('| **Total** | | |');
  p();
  p('The rules of thumb are provisional. Record actual hours at the end and correct them.');
  p();
  p('Price checks:');
  p();
  p('- [ ] **Floor.** Total hours times the lowest hourly figure you would accept. Quoting below the floor means paying to do the work.');
  p('- [ ] **Published anchor.** Your public per-area discovery price times the number of areas. A quote under this number undercuts your own price list.');
  p('- [ ] **Proportion.** The audit fee is small next to the first build it leads to, and it is credited toward that build on the published terms.');
  p('- [ ] **Scope in writing.** Areas, operations, sessions, deliverables, and the out-of-scope list are on one page the client has agreed to.');
  p();
  return out.join('\n');
}

function main() {
  const args = parseArgs(process.argv.slice(2));
  const bank = JSON.parse(fs.readFileSync(args.bank, 'utf8'));
  const problems = checkBank(bank);
  if (problems.length) {
    for (const pr of problems) console.error(`error: ${pr}`);
    process.exit(1);
  }
  if (args.check) {
    const q = bank.modules.reduce((sum, m) => sum + m.questions.length, 0);
    console.log(`intake bank ${bank.intake_version} (${bank.maturity}): ${bank.modules.length} modules, ${q} questions, every answer routed to a manifest section`);
    return;
  }
  if (args.list) {
    for (const m of bank.modules) {
      console.log(`${m.core ? 'core    ' : 'optional'}  ${m.id.padEnd(12)} ${m.title}${m.when ? `. ${m.when}` : ''}`);
    }
    return;
  }
  const known = new Set(bank.modules.filter((m) => !m.core).map((m) => m.id));
  for (const id of args.modules) {
    if (!known.has(id)) fail(`unknown optional module "${id}". Run --list to see them.`);
  }
  const picked = bank.modules.filter((m) => m.core || args.modules.includes(m.id));
  const md = render(bank, picked, args.areas);
  if (args.out) {
    fs.writeFileSync(args.out, md);
    console.error(`wrote ${args.out}`);
  } else {
    process.stdout.write(md);
  }
}

main();
