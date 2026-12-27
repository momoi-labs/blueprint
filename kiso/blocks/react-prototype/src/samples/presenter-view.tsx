import { useState } from "react";
import { PresenterView, Slide } from "@momoi-labs/kiso-react";

const slides = [
  { title: "Why write a function?", notes: "Ask who already uses functions." },
  { title: "Your first function", notes: "Type the example live." },
  { title: "What to remember", notes: "Leave five minutes for questions." },
];

export function LessonPresenter({ startedAt }: { startedAt: Date }) {
  const [index, setIndex] = useState(0);
  const current = slides[index];
  const next = slides[index + 1];

  return (
    <PresenterView
      current={<Slide layout="title" title={current?.title} />}
      next={next && <Slide layout="title" title={next.title} />}
      notes={current?.notes}
      position={`${index + 1} / ${slides.length}`}
      startedAt={startedAt}
      onPrevious={() => setIndex(Math.max(0, index - 1))}
      onNext={() => setIndex(Math.min(slides.length - 1, index + 1))}
    />
  );
}
