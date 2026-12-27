import { Button, Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@momoi-labs/kiso-react";

export function TooltipDemo() {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button>Email notifications</Button>
        </TooltipTrigger>
        <TooltipContent>
          Receive an email when a project you follow changes.
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
