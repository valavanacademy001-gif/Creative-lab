import type { StaticImageData } from "next/image";
import guitarImg from "./assets/guitar.jpg";
import guitarMask from "./assets/guitar-mask.png";
import flowerImg from "./assets/flower.jpg";
import flowerMask from "./assets/flower-mask.png";
import carImg from "./assets/car.jpg";
import carMask from "./assets/car-mask.png";
import birdImg from "./assets/bird.jpg";
import birdMask from "./assets/bird-mask.png";
import portraitImg from "./assets/portrait.jpg";
import portraitMask from "./assets/portrait-mask.png";
import coupleImg from "./assets/couple.jpg";
import coupleMask from "./assets/couple-mask.png";

export type CutoutLevel = "Easy" | "Medium" | "Hard";

export interface PhotoCutoutScene {
  slug: string;
  title: string;
  level: CutoutLevel;
  tip: string;
  image: StaticImageData;
  /** White = subject, black = background; same pixel size as `image`. */
  mask: StaticImageData;
  width: number;
  height: number;
}

/** Ordered easy → hard. Photos are ~1000px on the long side; masks were derived offline. */
export const PHOTO_CUTOUT_SCENES: PhotoCutoutScene[] = [
  {
    slug: "guitar",
    title: "Acoustic Guitar",
    level: "Easy",
    tip: "Long smooth curves on the body, straight lines on the neck.",
    image: guitarImg,
    mask: guitarMask,
    width: 1000,
    height: 1000,
  },
  {
    slug: "flower",
    title: "Blue Flower",
    level: "Easy",
    tip: "Sharp petal tips: click for corners, drag for the leaf curves.",
    image: flowerImg,
    mask: flowerMask,
    width: 1000,
    height: 1000,
  },
  {
    slug: "car",
    title: "Black SUV",
    level: "Medium",
    tip: "Leave the floor shadow out. Watch the mirror and wheel arches.",
    image: carImg,
    mask: carMask,
    width: 1000,
    height: 684,
  },
  {
    slug: "bird",
    title: "Sparrow on a Branch",
    level: "Medium",
    tip: "Tail feathers, toes and leaf edges need many small curves.",
    image: birdImg,
    mask: birdMask,
    width: 1000,
    height: 777,
  },
  {
    slug: "portrait",
    title: "Portrait · White Shirt",
    level: "Hard",
    tip: "White shirt on a white wall: zoom in to find the faint edge.",
    image: portraitImg,
    mask: portraitMask,
    width: 1000,
    height: 666,
  },
  {
    slug: "couple",
    title: "Couple on Red",
    level: "Hard",
    tip: "Two people, long hair and fingers. Zoom in and take it slow.",
    image: coupleImg,
    mask: coupleMask,
    width: 1000,
    height: 619,
  },
];
