const { test, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { apri } = require("./helpers");

let ctx;
before(async () => { ctx = await apri(); });
after(async () => { await ctx.browser.close(); });

test("proposta del codice CER secondo la tabella CNR", async () => {
  const r = await ctx.page.evaluate(() => [["Acetone", "67-64-1"], ["Diclorometano", "75-09-2"], ["Acido cloridrico", "7647-01-0"], ["Idrossido di sodio", "1310-73-2"]]
    .map(([nome, cas]) => proponiCER([{ nome, cas }]).cer));
  assert.deepEqual(r, ["07 07 04*", "07 07 03*", "06 01 06*", "06 02 05*"]);
});

test("alogenuri inorganici e acqua non falsano la proposta", async () => {
  const r = await ctx.page.evaluate(() => [proponiCER([{ nome: "Cloruro di sodio", cas: "" }]).cer,
    proponiCER([{ nome: "Etanolo", cas: "64-17-5" }, { nome: "Acqua", cas: "7732-18-5" }]).cer]);
  assert.deepEqual(r, ["16 05 07*", "07 07 04*"]);
});

test("HP suggerite dalle frasi H", async () => {
  assert.equal(await ctx.page.evaluate(() => hpDaH(["H225", "H319", "H411"]).join(",")), "HP3,HP4,HP14");
});

test("etichetta rifiuto: CER, «R» per i pericolosi, nessun errore", async () => {
  const r = await ctx.page.evaluate(() => {
    const d = { nome: "Acetone", picto: ["GHS02"], rifiuto: { cer: "07 07 04*", desc: "Acetone", hp: ["HP3"], mostraHP: true } };
    const x = generaEtichetta(d, { w: 105, h: 148 });
    return { R: x.svg.includes(">R<"), cer: x.svg.includes("04*"), nonPeric: !generaEtichetta({ nome: "x", picto: [], rifiuto: { cer: "15 02 03", hp: [] } }, { w: 74, h: 52 }).svg.includes(">R<") };
  });
  assert.deepEqual(r, { R: true, cer: true, nonPeric: true });
});
