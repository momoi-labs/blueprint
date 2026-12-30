import { useEffect, useRef } from "react";
import { patternTitles, loadPattern } from "virtual:kiso-patterns";
import {
  Alert,
  AlertContent,
  AlertLabel,
  AlertMessage,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  Link,
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
  Skeleton,
} from "@momoi-labs/kiso-react";
import { patternAddress } from "../routes";
import { ContractBlocks } from "./contract-blocks";
import { useLoaded } from "./use-loaded";
import { useScrollFocus } from "./use-scroll-focus";

const patternFolder = "kiso/docs/patterns";
const patternUrl = (id: string) => `https://github.com/momoi-labs/blueprint/blob/main/${patternFolder}/${id}.md`;

export type PatternExample = { href: string; label: string };

function PatternHeading({ id, title, examples }: { id: string; title: string | undefined; examples: PatternExample[] }) {
  return (
    <div className="catalog-heading">
      <Breadcrumb aria-label="Guide location">
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink href="#example">Layouts</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbPage>{title ?? "Not found"}</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <PageHeader>
        <PageHeaderTitle tabIndex={-1}>{title ?? "Pattern guide not found"}</PageHeaderTitle>
        <PageHeaderDescription>{title ? "Pattern guide" : "No pattern has this address."}</PageHeaderDescription>
      </PageHeader>
      {title ? (
        <p className="component-facts muted t-label">
          {examples.length > 0 && <span>In use: {examples.map(({ href, label }, index) => (
            <span key={href}>{index > 0 && ", "}<Link href={href}>{label}</Link></span>
          ))}</span>}
          <span>Source: <Link href={patternUrl(id)} target="_blank" rel="noreferrer">{patternFolder}/{id}.md</Link></span>
        </p>
      ) : <div><Button asChild><a href="#example">Show all layouts</a></Button></div>}
    </div>
  );
}

function PatternGuide({ id, title, section, examples }: { id: string; title: string; section: string | undefined; examples: PatternExample[] }) {
  const { value: pattern, failed, retry } = useLoaded(id, async () => (await loadPattern[id]()).default);
  const settled = pattern !== undefined || failed;
  const content = useRef<HTMLDivElement>(null);
  useScrollFocus(content, pattern !== undefined);

  useEffect(() => {
    if (!section || !pattern) return;
    const heading = document.getElementById(patternAddress(id, section));
    if (!heading) return;
    heading.scrollIntoView({ block: "start", behavior: "instant" });
    heading.focus({ preventScroll: true });
  }, [id, section, pattern]);

  return (
    <div className="component-page">
      <PatternHeading id={id} title={title} examples={examples} />
      {pattern && (
        <nav className="component-contents" aria-label="On this page">
          <p className="t-caps">On this page</p>
          <ul>
            {pattern.sections.map(({ id: key, title: name }) => <li key={key}><a href={`#${patternAddress(id, key)}`}>{name}</a></li>)}
          </ul>
        </nav>
      )}
      <div ref={content} className="catalog-sections" aria-busy={!settled}>
        {failed && (
          <Alert variant="error">
            <AlertContent>
              <AlertLabel>Error</AlertLabel>
              <AlertMessage>The {title} guide did not load.</AlertMessage>
              <div className="demo-row">
                <Button size="sm" onClick={retry}>Try again</Button>
                <Link href={patternUrl(id)}>Read the guide on GitHub</Link>
              </div>
            </AlertContent>
          </Alert>
        )}
        {!settled && <Skeleton className="component-loading" />}
        {pattern && <>
          {pattern.lead.length > 0 && <div className="contract-text"><ContractBlocks blocks={pattern.lead} label={title} /></div>}
          {pattern.sections.map(({ id: key, title: name, blocks }) => (
            <section key={key} className="catalog-section" aria-labelledby={patternAddress(id, key)}>
              <h2 id={patternAddress(id, key)} className="t-h2" tabIndex={-1}>{name}</h2>
              <div className="contract-text"><ContractBlocks blocks={blocks} label={`${title}: ${name}`} /></div>
            </section>
          ))}
        </>}
      </div>
    </div>
  );
}

export function PatternPage({ id, section, examples = [] }: { id: string; section: string | undefined; examples: PatternExample[] | undefined }) {
  const title = Object.hasOwn(patternTitles, id) ? patternTitles[id] : undefined;
  if (title === undefined) return <PatternHeading id={id} title={undefined} examples={[]} />;
  return <PatternGuide key={id} id={id} title={title} section={section} examples={examples} />;
}
