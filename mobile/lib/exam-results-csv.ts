export type ExamResultRow = { key: string; title: string; subject: string; day: string; correct: string; total: string; selected: boolean };

export function parseExamCsv(text: string): ExamResultRow[] {
  const lines: string[][] = [];
  let cell = ""; let line: string[] = []; let quoted = false;
  const source = text.replace(/^\uFEFF/, "");
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (c === '"') {
      if (quoted && source[i + 1] === '"') { cell += '"'; i++; }
      else if (quoted || !cell.length) quoted = !quoted;
      else cell += c;
    } else if (c === "," && !quoted) { line.push(cell); cell = ""; }
    else if ((c === "\n" || c === "\r") && !quoted) {
      if (c === "\r" && source[i + 1] === "\n") i++;
      line.push(cell); if (line.some(value => value.trim())) lines.push(line);
      cell = ""; line = [];
    } else cell += c;
  }
  if (quoted) throw new Error("ملف CSV فيه علامة اقتباس غير مكتملة.");
  line.push(cell); if (line.some(value => value.trim())) lines.push(line);
  const [header, ...rows] = lines;
  const columns = ["title", "subject", "date", "correct", "total"].map(field => header?.findIndex(value => value.trim().toLowerCase() === field) ?? -1);
  if (columns.includes(-1) || !rows.length || rows.length > 50) throw new Error("الملف يحتاج الأعمدة title,subject,date,correct,total ومن صف إلى ٥٠ صفًا.");
  return rows.map((cells, index) => {
    const [title, subject, day, correct, total] = columns.map(position => (cells[position] ?? "").trim());
    return { key: `csv-${index}`, title, subject, day, correct, total, selected: true };
  });
}

export const normalizeExamValue = (text: string) => text.trim().replace(/\s+/g, " ").toLowerCase();

export function validExamResult(row: ExamResultRow, subjects: Map<string, number>, today: string) {
  const date = new Date(`${row.day}T12:00:00Z`);
  return Boolean(row.title.trim() && row.title.length <= 200 && subjects.has(normalizeExamValue(row.subject)) &&
    /^\d{4}-\d{2}-\d{2}$/.test(row.day) && Number.isFinite(+date) && date.toISOString().slice(0, 10) === row.day &&
    row.day >= "2020-01-01" && row.day <= today && /^\d+$/.test(row.correct) && /^\d+$/.test(row.total) &&
    +row.total >= 1 && +row.total <= 500 && +row.correct <= +row.total);
}
