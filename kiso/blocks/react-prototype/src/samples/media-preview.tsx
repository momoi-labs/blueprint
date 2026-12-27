import { useState } from "react";
import {
  AudioPreview,
  DetailSelect,
  ImagePreview,
} from "@momoi-labs/kiso-react";

const voices = [
  { name: "Clara", url: "/voices/clara.mp3", about: "Calm, for long reading." },
  { name: "Hugo", url: "/voices/hugo.mp3", about: "Bright, for short alerts." },
];

export function VoicePicker() {
  const [voice, setVoice] = useState("Clara");

  return (
    <div className="stack">
      <ImagePreview src="/covers/episode-12.png" alt="Cover of episode 12" />
      <DetailSelect
        label="Narrator voice"
        value={voice}
        onValueChange={setVoice}
        options={voices.map(({ name, url, about }) => ({
          value: name,
          label: name,
          description: about,
          illustration: <AudioPreview src={url} label={`Play ${name}`} />,
        }))}
      />
    </div>
  );
}
