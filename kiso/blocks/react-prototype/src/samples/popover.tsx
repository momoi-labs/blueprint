import {
  Button,
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@momoi-labs/kiso-react";

export function MemberPopover() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button>3 members</Button>
      </PopoverTrigger>
      <PopoverContent aria-label="Project members">
        <ul>
          <li>Alex Morgan, owner</li>
          <li>Sam Rivera, editor</li>
          <li>Kim Tanaka, viewer</li>
        </ul>
      </PopoverContent>
    </Popover>
  );
}
