import type { ReactNode } from "react";
import { FileText } from "lucide-react";
import {
  Button, CodeBlock, Link, PageHeader, PageHeaderDescription, PageHeaderTitle, Tabs, TabsContent, TabsList, TabsTrigger, WindowFrame,
} from "@momoi-labs/kiso-react";
import { tsx } from "../../../../kiso/blocks/react-prototype/src/code-highlight";
import FirstScreen from "./first-screen";
import firstScreen from "./first-screen.tsx?raw";
import "./start.css";

const contracts = "/llms-full.txt";

const mainFile = `import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "@momoi-labs/kiso-react/styles.css";
import App from "./App.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);`;

const fonts = `<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@400;500&display=swap" />`;

const agentPrompt = (url: string) => `Build this interface with @momoi-labs/kiso-react.

1. Read ${url}. It holds the contract of every Kiso component and pattern.
2. Install @momoi-labs/kiso-react if it is missing, and import @momoi-labs/kiso-react/styles.css once, before other styles.
3. Pick the pattern that fits the screen, then compose it from the components that pattern names.
4. Follow each contract: when to use it, when not to, its states, keyboard and accessibility rules.
5. Use Kiso tokens for color, spacing and type. Do not write raw values or override a component's styles.
6. If no component fits, stop and say what is missing. Do not build a parallel one.`;

const agentRules = (url: string) => `## Interface

This project builds its interface with @momoi-labs/kiso-react. Before you add or
change a screen, read the contracts at ${url}
and follow them. Do not create a component that Kiso already has.`;

function Step({ title, children }: { title: string; children: ReactNode }) {
  return <li className="start-step"><h2 className="t-h3">{title}</h2>{children}</li>;
}

function FirstScreenPreview() {
  return <div className="page">{FirstScreen().props.children}</div>;
}

function ReactPath() {
  return (
    <ol className="start-steps">
      <Step title="Create the app">
        <p>Skip this step if you already have a React 19 app.</p>
        <CodeBlock terminal wrap title="Terminal" copy="command" code={"npm create vite@latest my-app -- --template react-ts --no-interactive\ncd my-app"} />
      </Step>
      <Step title="Install Kiso">
        <CodeBlock terminal wrap title="Terminal" copy="command" code="npm install @momoi-labs/kiso-react" />
      </Step>
      <Step title="Import the styles">
        <p>Replace <code>src/main.tsx</code>. In an app of your own, add only the <code>styles.css</code> import, before your other styles.</p>
        <CodeBlock wrap title="src/main.tsx" copy="code" highlight={tsx} code={mainFile} />
      </Step>
      <Step title="Add the first screen">
        <p>Replace <code>src/App.tsx</code>.</p>
        <CodeBlock wrap title="src/App.tsx" copy="code" highlight={tsx} code={firstScreen.trimEnd()} />
      </Step>
      <Step title="Run it">
        <CodeBlock terminal wrap title="Terminal" copy="command" code="npm run dev" />
        <p>Open the address that Vite prints. You should see this screen:</p>
        <WindowFrame title="localhost:5173">
          <div className="start-result" role="img" aria-label="The first screen: a Products page with a search field and a table of three products">
            <div inert><FirstScreenPreview /></div>
          </div>
        </WindowFrame>
      </Step>
      <Step title="Load the fonts">
        <p>Kiso does not load fonts for you. Add these tags to the <code>head</code> of <code>index.html</code>, or serve Inter and JetBrains Mono yourself.</p>
        <CodeBlock wrap title="index.html" copy="code" highlight={tsx} code={fonts} />
      </Step>
      <Step title="Pick a look">
        <p>Choose a preset or an accent on <Link href="#theme">Theme</Link>, then use Export to copy its attributes into your <code>html</code> tag. Next, see the <Link href="#components">components</Link> and the <Link href="#example">layouts</Link>.</p>
      </Step>
    </ol>
  );
}

function AgentPath() {
  const url = new URL(contracts, window.location.href).href;
  return (
    <ol className="start-steps">
      <Step title="Know what the agent reads">
        <p>Every Kiso component and pattern has a contract in Markdown. It says when to use it, when not to, which states it has, and how it works with a keyboard and a screen reader. One text file joins all of them, so an agent can load the whole system in one request.</p>
        <p>The file follows the main branch, so it can describe a change that is not on npm yet.</p>
        <div><Button asChild><a href={contracts}><FileText className="icon" aria-hidden="true" />Open llms-full.txt</a></Button></div>
      </Step>
      <Step title="Give it the task">
        <p>Paste this prompt, then describe the screen you want.</p>
        <CodeBlock title="Prompt" copy="prompt" wrap code={agentPrompt(url)} />
      </Step>
      <Step title="Keep the rule in the project">
        <p>Add this to <code>AGENTS.md</code>, or to the instruction file your agent reads, so every new task starts from the contracts.</p>
        <CodeBlock title="AGENTS.md" copy="rule" wrap code={agentRules(url)} />
      </Step>
    </ol>
  );
}

export function Start({ agent }: { agent: boolean }) {
  return (
    <div className="start-page">
      <div className="catalog-heading">
        <PageHeader>
          <PageHeaderTitle tabIndex={-1}>Start</PageHeaderTitle>
          <PageHeaderDescription>Get a working Kiso screen in a React app. Follow the steps yourself, or hand them to a coding agent.</PageHeaderDescription>
        </PageHeader>
      </div>
      <Tabs value={agent ? "agent" : "react"} onValueChange={path => { window.location.hash = path === "agent" ? "start/agent" : "start"; }}>
        <TabsList aria-label="Ways to start">
          <TabsTrigger value="react">React</TabsTrigger>
          <TabsTrigger value="agent">Coding agent</TabsTrigger>
        </TabsList>
        <TabsContent value="react"><ReactPath /></TabsContent>
        <TabsContent value="agent"><AgentPath /></TabsContent>
      </Tabs>
    </div>
  );
}
