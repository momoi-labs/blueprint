import { mount, signal, View } from "nsh";
import { Button, setKisoAppearance, Slider, Stepper } from "@momoi-labs/kiso-nsh";

function RangeFixture() {
  const level = signal(50);
  const down = signal(10);
  const up = signal(0);
  const fraction = signal(0);
  const drag = signal(70);
  const locked = signal(40);
  return (
    <View testID="root" class="gap-6 p-6 bg-background">
      <Button onPress={() => setKisoAppearance({ visualStyle: "aresta" })}>Aresta style</Button>
      <Slider testID="level" class="w-60" value={level()} min={0} max={100} unit="%" accessibilityLabel="Level" onChange={(v) => level.set(v)} />
      <Stepper testID="down" value={down()} min={0} max={10} step={3} accessibilityLabel="Down stepper" onChange={(v) => down.set(v)} />
      <Stepper testID="up" value={up()} min={0} max={10} step={3} accessibilityLabel="Up stepper" onChange={(v) => up.set(v)} />
      <Slider testID="fraction" class="w-60" value={fraction()} min={-1} max={0.2} step={1} accessibilityLabel="Fraction" onChange={(v) => fraction.set(v)} />
      <Slider testID="drag" class="w-60" value={drag()} min={0} max={100} unit="%" accessibilityLabel="Drag" onChange={(v) => drag.set(v)} />
      <Slider testID="locked" class="w-60" value={locked()} min={0} max={100} unit="%" disabled accessibilityLabel="Locked" onChange={(v) => locked.set(v)} />
    </View>
  );
}

mount(RangeFixture);
