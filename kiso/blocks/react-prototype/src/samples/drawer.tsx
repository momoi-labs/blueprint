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

export function EditProjectDrawer() {
  return (
    <Drawer>
      <DrawerTrigger asChild>
        <Button>Edit project</Button>
      </DrawerTrigger>
      <DrawerContent placement="side">
        <DrawerHeader>
          <DrawerTitle>Edit project</DrawerTitle>
          <DrawerDescription>Changes apply to every member.</DrawerDescription>
        </DrawerHeader>
        <DrawerBody>
          <FormField label="Project name" defaultValue="Website refresh" />
        </DrawerBody>
        <DrawerFooter>
          <DrawerClose asChild>
            <Button variant="primary">Done</Button>
          </DrawerClose>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
