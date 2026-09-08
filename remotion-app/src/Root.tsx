import { AbsoluteFill, Composition } from "remotion";

const Placeholder: React.FC = () => <AbsoluteFill style={{ backgroundColor: "#f7f3e8" }} />;

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="MainVideo"
      component={Placeholder}
      width={1080}
      height={1920}
      fps={30}
      durationInFrames={300}
    />
  );
};
