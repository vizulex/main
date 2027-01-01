import { Composition, Still } from "remotion";
import {Banner} from "./banner/Banner";
import {Coffee} from "./coffee/Coffee";
import {Notebook} from "./notebook/Notebook";
import {StyleDemo, DEMO_LEN} from "./styledemo/StyleDemo";
import {StyleMin, MIN_LEN} from "./styledemo/StyleMin";
import {StyleH, H_LEN} from "./styledemo/StyleH";
import { Hello } from "./Hello";
import { Intro } from "./intro/Intro";
import { Episode } from "./episode/Episode";
import ep1 from "./episode/data/ep1.json";
import {Reel} from "./reels/Reel";
import reels from "./reels/data/reels.json";
import {Reel2} from "./reels/Reel2";
import reels2 from "./reels/data/reels2.json";
import {Ep2} from "./ep2/Ep2";
import ep2 from "./ep2/data/ep2.json";

export const Root = () => (
  <>
    {/* Вертикальный формат 9:16 для Reels / TikTok */}
    <Composition id="Hello" component={Hello} durationInFrames={90} fps={30} width={1080} height={1920} />
    {/* Интро подкаста «Анти брейнрот», 15 с, 16:9. Номер эпизода: --props='{"episode":2}' */}
    <Composition id="PodcastIntro" component={Intro} durationInFrames={450} fps={30} width={1920} height={1080}
      defaultProps={{ episode: 1, photo: "intro/st/me_happy.svg" }} />
    {/* Эпизод 1: «Тайм-менеджмент — это не про календарь». aroll.mp4 и photo.jpg лежат в public/ (не в git) */}
    <Composition id="Episode1" component={Episode} durationInFrames={Math.round(ep1.total * 30)} fps={30} width={1920} height={1080}
      defaultProps={{ aroll: "ep1/aroll.mp4", photo: "intro/photo.jpg", episode: 1 }} />
    {/* Эпизод 2 «Инструкция к мозгу: дофамин» — коллажный стиль, aroll в public/ep2 (не в git) */}
    <Composition id="Episode2" component={Ep2} durationInFrames={Math.round(ep2.total * 30)} fps={30} width={1920} height={1080} defaultProps={{photo: "intro/photo.jpg"}} />
    {/* Рилсы из эпизода 1: 1080×1920, таймлайн и графика в reels/data/reels.json */}
    {reels.map((r) => (
      <Composition key={r.id} id={`Reel-${r.id}`} component={Reel} durationInFrames={Math.ceil(r.dur * 30)} fps={30} width={1080} height={1920} defaultProps={{id: r.id}} />
    ))}
    {/* Рилсы 2-го выпуска: исходники public/ep2r (не в git) */}
    {reels2.map((r) => (
      <Composition key={r.id} id={`Reel2-${r.id}`} component={Reel2} durationInFrames={Math.ceil(r.dur * 30)} fps={30} width={1080} height={1920} defaultProps={{id: r.id}} />
    ))}
    {/* Баннер YouTube-канала */}
    <Still id="YTBanner" component={Banner} width={2560} height={1440} defaultProps={{guides: false}} />
    {/* Рилс «Мона Лиза» (субтитры в чашке кофе), исходники public/ep2r/coffee */}
    <Composition id="CoffeeReel" component={Coffee} durationInFrames={1113} fps={30} width={1080} height={1920} />
    <Composition id="CoffeeReelPlain" component={Coffee} durationInFrames={1113} fps={30} width={1080} height={1920} defaultProps={{plain: true}} />
    {/* Рилс «5 нишевых хобби» (субтитры на блокноте), исходники public/ep2r/notebook */}
    <Composition id="NotebookReel" component={Notebook} durationInFrames={2980} fps={30} width={1080} height={1920} />
    {/* Стиль-меню: примеры монтажных приёмов на видео «5 хобби», исходники public/sd (не в git) */}
    <Composition id="StyleMin" component={StyleMin} durationInFrames={MIN_LEN} fps={30} width={1080} height={1920} defaultProps={{kind: "V1", t0: 4.9}} />
    <Composition id="StyleH" component={StyleH} durationInFrames={H_LEN} fps={30} width={1080} height={1920} defaultProps={{kind: "R1", t0: 17.6}} />
      <Composition id="StyleDemo" component={StyleDemo} durationInFrames={DEMO_LEN} fps={30} width={1080} height={1920} defaultProps={{kind: "R1", t0: 4.9}} />
  </>
);
