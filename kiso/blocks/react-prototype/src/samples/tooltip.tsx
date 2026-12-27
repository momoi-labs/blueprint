import {
  Button,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@momoi-labs/kiso-react";

export function FollowButton({ onFollow }: { onFollow: () => void }) {
  return (
    <TooltipProvider>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button onClick={onFollow}>Follow project</Button>
        </TooltipTrigger>
        <TooltipContent>
          You get an email when this project changes.
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
