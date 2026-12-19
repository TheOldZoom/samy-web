import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";

export function FaqList({
  entries,
}: {
  entries: ReadonlyArray<readonly [string, string]>;
}) {
  return (
    <Accordion type="single" collapsible className="grid gap-2.5">
      {entries.map(([question, answer]) => (
        <AccordionItem
          key={question}
          value={question}
          className="overflow-hidden rounded-[14px] border border-border bg-card shadow-[var(--panel-shadow)] last:border-b"
        >
          <AccordionTrigger className="px-4 py-[17px] text-[15px] font-semibold hover:no-underline hover:text-white sm:px-5">
            {question}
          </AccordionTrigger>
          <AccordionContent className="px-4 pb-5 text-[15px] leading-relaxed text-muted-foreground sm:px-5">
            {answer}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
