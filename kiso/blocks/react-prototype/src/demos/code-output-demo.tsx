import { useRef, useState } from "react";
import { Badge, Button, CodeEditor, ErrorDetail, FormField, OutputMessages, OutputPanel, ResultGrid, TestRunner,
  type OutputPanelState, type TestResult } from "@momoi-labs/kiso-react";
import { sql } from "../code-highlight";

const query = `create table alunos (id int, nome text, nota numeric);
insert into alunos values (1, 'Ana', 9.5), (2, 'Bruno', null);
select id, nome, nota
from aluno
order by id;`;

const columns = [{ name: "id", type: "int4" }, { name: "nome", type: "text" }, { name: "nota", type: "numeric" },
  { name: "turma", type: "text" }, { name: "atualizado_em", type: "timestamptz" }];
const rows = [
  [1, "Ana", 9.5, "2026-A", "2026-12-14 09:41:02-03"],
  [2, "Bruno", null, "2026-A", "2026-12-14 09:41:02-03"],
  [3, "Carla", 7.25, null, "2026-12-14 09:41:03-03"],
];

export function OutputPanelDemo() {
  const [code, setCode] = useState(query);
  const [state, setState] = useState<OutputPanelState>("done");
  const [tab, setTab] = useState("messages");
  const [active, setActive] = useState<number | undefined>(3);
  const [errorLine, setErrorLine] = useState<number | undefined>(4);
  const input = useRef<HTMLTextAreaElement>(null);
  const jump = (line: number | undefined) => {
    setErrorLine(line);
    setActive(undefined);
    const editor = input.current;
    if (!editor || line === undefined) return;
    const start = code.split("\n").slice(0, line - 1).join("\n").length + (line > 1 ? 1 : 0);
    editor.focus();
    editor.setSelectionRange(start, start);
  };
  const error = <ErrorDetail code="42P01" message={'relation "aluno" does not exist'} line={4}
    hint={'Did you mean "alunos"?'} context="SQL statement" detail="The query names a table that was not created."
    onJump={jump} />;
  return <div className="stack">
    <FormField label="Query">
      <CodeEditor ref={input} value={code} onChange={event => setCode(event.target.value)} highlight={sql} rows={6}
        errorLine={errorLine} activeLine={active} />
    </FormField>
    <div className="row" style={{ flexWrap: "wrap" }}>
      <Button size="sm" onClick={() => { setState("running"); setTimeout(() => setState("done"), 600); }}>Run</Button>
      <Button size="sm" variant="ghost" onClick={() => { setErrorLine(undefined); setActive(3); }}>Clear error</Button>
      <Button size="sm" variant="ghost" onClick={() => setState("idle")}>Reset</Button>
    </div>
    <OutputPanel title="Output" state={state} value={tab} onValueChange={setTab}
      meta={<><Badge variant="success">live</Badge><span>PostgreSQL 17</span></>}
      tabs={[
        { value: "messages", label: "Messages", count: 4, content: <div className="stack">
          <OutputMessages messages={[
            { kind: "ok", text: "CREATE TABLE" },
            { kind: "ok", text: "INSERT 0 2" },
            { kind: "notice", text: 'table "alunos" has 2 rows', context: "PL/pgSQL function inline_code_block line 3" },
            { kind: "warning", text: "nota is NULL for 1 row", note: "Use coalesce to show 0." },
          ]} />
          {errorLine !== undefined && error}
        </div> },
        { value: "result", label: "Result", count: rows.length, content:
          <ResultGrid columns={columns} rows={rows} durationLabel="4 ms" label="Query result" /> },
        { value: "tests", label: "Tests", count: results.length, content: <TestRunner tests={results} planCount={5} /> },
        { value: "info", label: "Info", content: <OutputMessages messages={[
          { kind: "info", text: "server_version 17.2" }]} /> },
      ]} />
  </div>;
}

const results: TestResult[] = [
  { id: "1", index: 1, name: "has_table(alunos)", status: "pass", durationMs: 2, group: "Exercise 1" },
  { id: "2", index: 2, name: "has_column(alunos, nota)", status: "pass", durationMs: 1, group: "Exercise 1" },
  { id: "3", index: 3, name: "results_eq: count of students", status: "fail", durationMs: 6, group: "Exercise 2",
    detail: "Failed test 3: \"results_eq: count of students\"\nResults differ beginning at row 1", have: "(2)", want: "(3)",
    location: "tests/exercise-2.sql:12", line: 12 },
  { id: "4", index: 4, name: "results_eq: average grade", status: "fail", durationMs: 4, group: "Exercise 2",
    detail: "Failed test 4: \"results_eq: average grade\"", have: "(9.5)", want: "(8.375)",
    location: "tests/exercise-2.sql:18", line: 18 },
  { id: "5", index: 5, name: "is_empty(orphan grades)", status: "skip", group: "Exercise 3" },
];

export function TestRunnerDemo() {
  const [aborted, setAborted] = useState(false);
  const [jumped, setJumped] = useState<string>();
  const [run, setRun] = useState(results);
  return <div className="stack">
    <div className="row" style={{ flexWrap: "wrap" }}>
      <Button size="sm" variant="ghost" aria-pressed={aborted} onClick={() => setAborted(value => !value)}>
        {aborted ? "Show results" : "Abort the run"}
      </Button>
      {jumped && <span className="muted" role="status">Jumped to {jumped}</span>}
    </div>
    {aborted
      ? <TestRunner tests={results.slice(0, 2)} planCount={5} durationLabel="9 ms" onRerun={() => setAborted(false)}
          error={{ code: "XX000", message: "Looks like you planned 5 tests but ran 2",
            detail: "relation \"notas\" does not exist", line: 21, onJump: line => setJumped(`line ${line}`) }} />
      : <TestRunner tests={run} planCount={run === results ? 5 : undefined} durationLabel="13 ms"
          onRerun={() => { setJumped(undefined); setRun(results); }}
          onRerunFailed={() => { setJumped(undefined); setRun(results.filter(test => test.status === "fail")); }}
          onJump={test => setJumped(test.location)} />}
  </div>;
}
