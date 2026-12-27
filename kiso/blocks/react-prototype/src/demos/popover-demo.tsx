import {
  Button,
  KV,
  KVKey,
  KVValue,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
} from "@momoi-labs/kiso-react";

export function PopoverDemo() {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button>Project details</Button>
      </PopoverTrigger>
      <PopoverContent>
        <h3 className="t-h3">Project information</h3>
        <KV>
          <KVKey>Name</KVKey>
          <KVValue>Website refresh</KVValue>
          <KVKey>Owner</KVKey>
          <KVValue>Alex Morgan</KVValue>
        </KV>
        <PopoverClose asChild>
          <Button size="sm">Close</Button>
        </PopoverClose>
      </PopoverContent>
    </Popover>
  );
}
