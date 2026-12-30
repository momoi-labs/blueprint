import { useContext, useEffect, useRef, type MouseEvent, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { VisuallyHidden } from "radix-ui";
import {
  Alert,
  AlertContent,
  AlertLabel,
  AlertMessage,
  Badge,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  CodeBlock,
  Link,
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
  Skeleton,
} from "@momoi-labs/kiso-react";
import { findNeighbours, type CatalogEntry, type CatalogId } from "../catalog";
import { tsx } from "../code-highlight";
import { DemoOptionsContext } from "../demo-settings";
import { Demo } from "../demos";
import type { GalleryLook } from "../demos/demo-props";
import { pageSections, sectionAddress, type PageSection } from "../routes";
import { tableCode } from "../table-code";
import { ContractBlocks } from "./contract-blocks";
import { NoComponents } from "./no-components";
import { useComponentDocs } from "./use-component-docs";
import { useScrollFocus } from "./use-scroll-focus";

const contractFolder = "kiso/docs/components";
const contractUrl = (id: string) => `https://github.com/momoi-labs/blueprint/blob/main/${contractFolder}/${id}.md`;
const everyPage: PageSection[] = ["demo", "code", "when-to-use", "when-not-to-use", "accessibility"];

function sampleFile(sample: string) {
  const name = /^export (?:default )?function (\w+)/m.exec(sample)?.[1] ?? "Example";
  return `${name.replace(/(?<=[a-z0-9])(?=[A-Z])/g, "-").toLowerCase()}.tsx`;
}

function ComponentHeading({ entry, onShowAll }: { entry: CatalogEntry | undefined; onShowAll: (event: MouseEvent) => void }) {
  const title = entry?.[1] ?? "Component not found";
  return (
    <div className="catalog-heading">
      <Breadcrumb aria-label="Component location">
        <BreadcrumbList>
          <BreadcrumbItem><BreadcrumbLink href="#components" onClick={onShowAll}>Components</BreadcrumbLink></BreadcrumbItem>
          <BreadcrumbSeparator />
          <BreadcrumbItem><BreadcrumbPage>{entry?.[1] ?? "Not found"}</BreadcrumbPage></BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <PageHeader>
        <PageHeaderTitle tabIndex={-1}>{title}</PageHeaderTitle>
        {entry && <PageHeaderDescription>{entry[3]}</PageHeaderDescription>}
      </PageHeader>
      {entry && (
        <p className="component-facts">
          <Badge>{entry[2]}</Badge>
          <span className="muted t-label">Contract: <Link href={contractUrl(entry[0])}>{contractFolder}/{entry[0]}.md</Link></span>
        </p>
      )}
    </div>
  );
}

function OnThisPage({ id, sections }: { id: CatalogId; sections: PageSection[] }) {
  return (
    <nav className="component-contents" aria-label="On this page">
      <p className="t-caps">On this page</p>
      <ul>
        {sections.map((section) => (
          <li key={section}><a href={`#${sectionAddress(id, section)}`}>{pageSections[section]}</a></li>
        ))}
      </ul>
    </nav>
  );
}

function PageSectionBlock({ id, section, children }: { id: CatalogId; section: PageSection; children: ReactNode }) {
  const address = sectionAddress(id, section);
  return (
    <section id={section === "demo" ? id : undefined} className="catalog-section" aria-labelledby={address}>
      <h2 id={address} className="t-h2" tabIndex={-1}>{pageSections[section]}</h2>
      {children}
    </section>
  );
}

function Neighbours({ id }: { id: CatalogId }) {
  const { previous, next } = findNeighbours(id);
  return (
    <nav className="component-neighbours" aria-label="Previous and next component">
      {previous && (
        <Button asChild>
          <a href={`#components/${previous[0]}`} rel="prev">
            <ChevronLeft className="icon" aria-hidden="true" />
            <VisuallyHidden.Root>Previous: </VisuallyHidden.Root>
            <span className="truncate">{previous[1]}</span>
          </a>
        </Button>
      )}
      {next && (
        <Button asChild className="component-next">
          <a href={`#components/${next[0]}`} rel="next">
            <VisuallyHidden.Root>Next: </VisuallyHidden.Root>
            <span className="truncate">{next[1]}</span>
            <ChevronRight className="icon" aria-hidden="true" />
          </a>
        </Button>
      )}
    </nav>
  );
}

function ComponentGuide({ entry, section, look, onShowAll }: {
  entry: CatalogEntry;
  section: PageSection | undefined;
  look: GalleryLook;
  onShowAll: (event: MouseEvent) => void;
}) {
  const [id, name] = entry;
  const { docs, failed, retry } = useComponentDocs(id);
  const demoOptions = useContext(DemoOptionsContext)?.options[id];
  const shown = docs
    ? (Object.keys(pageSections) as PageSection[]).filter((key) => key === "demo" || key === "code" || docs.sections.some((rules) => rules.id === key))
    : everyPage;
  const settled = docs !== undefined || failed;
  const content = useRef<HTMLDivElement>(null);
  useScrollFocus(content, docs !== undefined);

  useEffect(() => {
    if (!section || !settled) return;
    const heading = document.getElementById(sectionAddress(id, section));
    if (!heading) return;
    heading.scrollIntoView({ block: "start", behavior: "instant" });
    heading.focus({ preventScroll: true });
  }, [id, section, settled]);

  return (
    <div className="component-page">
      <ComponentHeading entry={entry} onShowAll={onShowAll} />
      <OnThisPage id={id} sections={shown} />
      <div ref={content} className="catalog-sections" aria-busy={!settled}>
        <PageSectionBlock id={id} section="demo">
          <div className="catalog-preview"><Demo id={id} {...look} /></div>
        </PageSectionBlock>
        {failed ? (
          <Alert variant="error">
            <AlertContent>
              <AlertLabel>Error</AlertLabel>
              <AlertMessage>The code and rules for {name} did not load.</AlertMessage>
              <div className="demo-row">
                <Button size="sm" onClick={retry}>Try again</Button>
                <Link href={contractUrl(id)}>Read the contract on GitHub</Link>
              </div>
            </AlertContent>
          </Alert>
        ) : docs ? <>
          <PageSectionBlock id={id} section="code">
            {id === "table" && <p className="muted t-label">The code follows the options chosen above.</p>}
            <CodeBlock code={id === "table" ? tableCode(docs.sample, demoOptions) : docs.sample} highlight={tsx} title={sampleFile(docs.sample)} copy="example" />
          </PageSectionBlock>
          {docs.sections.map((rules) => (
            <PageSectionBlock key={rules.id} id={id} section={rules.id}>
              <div className="contract-text"><ContractBlocks blocks={rules.blocks} label={`${name}: ${rules.title}`} /></div>
            </PageSectionBlock>
          ))}
        </> : everyPage.slice(1).map((key) => (
          <PageSectionBlock key={key} id={id} section={key}><Skeleton className="component-loading" /></PageSectionBlock>
        ))}
      </div>
      <Neighbours id={id} />
    </div>
  );
}

export function ComponentPage({ entry, ...props }: {
  entry: CatalogEntry | undefined;
  section: PageSection | undefined;
  look: GalleryLook;
  onShowAll: (event: MouseEvent) => void;
}) {
  if (entry) return <ComponentGuide key={entry[0]} entry={entry} {...props} />;
  return <>
    <ComponentHeading entry={undefined} onShowAll={props.onShowAll} />
    <NoComponents title="Component not found" onShowAll={props.onShowAll} />
  </>;
}
