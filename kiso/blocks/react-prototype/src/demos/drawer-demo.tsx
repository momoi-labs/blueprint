import {
  Button,
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  FormField,
} from "@momoi-labs/kiso-react";

export function DrawerDemo() {
  return (
    <div className="demo-row">
      {(["side", "bottom"] as const).map((placement) => (
        <Drawer key={placement}>
          <DrawerTrigger asChild>
            <Button>Open {placement} drawer</Button>
          </DrawerTrigger>
          <DrawerContent placement={placement}>
            <DrawerHeader>
              <DrawerTitle>Edit project</DrawerTitle>
              <DrawerDescription>
                Update the example project name.
              </DrawerDescription>
            </DrawerHeader>
            <DrawerBody>
              <FormField label="Name" defaultValue="Website refresh" />
            </DrawerBody>
            <DrawerFooter>
              <DrawerClose asChild>
                <Button>Close</Button>
              </DrawerClose>
            </DrawerFooter>
          </DrawerContent>
        </Drawer>
      ))}
    </div>
  );
}
