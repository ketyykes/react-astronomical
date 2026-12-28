import type zhTW from "../zh-TW/gravity";
import sky from "./sky";

export default {
  meta: {
    title: "Your weight on other planets: Moon, Mars, Jupiter and more",
    description:
      "Enter your weight and see what you would weigh on the Moon, Mars, Jupiter and six other worlds. At 60 kg (132 lb) on Earth, a scale on the Moon would read about 10 kg (22 lb). Then watch everyone jump at once and see who lands last.",
  },
  name: "Planet gravity",
  title: "Your weight on other planets",
  answer:
    "If you weigh 60 kg (132 lb) on Earth, a scale would read about 10 kg (22 lb) on the Moon, 22.6 kg (50 lb) on Mars and 141.6 kg (312 lb) on Jupiter.",
  intro:
    "The weaker the gravity, the less you weigh, the higher you jump and the longer you take to land.",
  worlds: {
    ...sky.planets,
    earth: "Earth",
    moon: "Moon",
    uranus: "Uranus",
    neptune: "Neptune",
    pluto: "Pluto",
  },
  jump: {
    title: "Everyone jumps at once",
    note: "Everyone pushes off as hard as it takes to jump 30 cm (12 in) on Earth. The animation runs in real time.",
    play: "Jump",
    scale: "m",
    height: "{{value}} m",
    time: "{{value}} s",
    caption:
      "The chart shows everyone at the top of their jump. Each figure is 170 cm (5 ft 7 in) tall, drawn to the same scale. The numbers are how high the feet get and how long until landing.",
  },
  weights: {
    title: "Your weight",
    note: "Your weight is only used in your browser. It is never sent anywhere or added to the page address.",
    label: "Your weight on Earth",
    unit: "Unit",
    units: { kg: "kg", lb: "lb" },
    error: "Enter a number above 0 and no more than {{max}}",
    noscript: "Shown for 60 kg (132 lb). Turn on JavaScript to enter your own weight.",
    value: "{{value}} {{unit}}",
    ratio: "{{ratio}} × Earth",
    announcement: "Moon {{moon}}, Mars {{mars}}, Jupiter {{jupiter}}",
  },
  faq: {
    title: "FAQ",
    mass: {
      question: "What is the difference between weight and mass?",
      answer:
        "Mass is how much matter you are made of, and weight is how hard gravity pulls on it. On the Moon your mass stays exactly the same, but <nasa>your weight drops to about one-sixth</nasa>. A scale measures weight and converts it to kilograms or pounds, so its reading changes from world to world.",
    },
    surface: {
      question: "Could you stand on Jupiter or Saturn?",
      answer:
        "No. <nasa>Jupiter has no solid surface</nasa>, and neither does Saturn, just gas and liquid all the way down. The numbers here are <notes>for the height where the pressure is 1 bar</notes>, about the same as at sea level on Earth. Uranus and Neptune are handled the same way.",
    },
    saturn: {
      question: "Saturn has 95 times Earth's mass, so why wouldn't you weigh more there?",
      answer:
        "Because Saturn is so big that you would be far from its center, and it spins fast. It has <mass>95 times Earth's mass</mass>, but it is also <size>about 9 times as wide</size>. Gravity weakens with distance, so the pull ends up close to Earth's. Saturn also turns once in under 11 hours, which cancels a little more of your weight at the equator and leaves 0.916 times Earth's gravity. Figures slightly above Earth's usually leave out the spin.",
    },
    station: {
      question: "Why do astronauts float on the space station?",
      answer:
        "Because the station and everyone in it are falling together. <nasa>Gravity up there is still about 90% as strong</nasa> as on the ground. The station is also moving so fast that its fall curves along with the Earth, so it keeps going around and never lands.",
    },
    apollo: {
      question: "How high did Apollo astronauts jump on the Moon?",
      answer:
        "Much lower than the 1.81 m shown here, because they were wearing spacesuits. In 1972, John Young of Apollo 16 <nasa>jumped while saluting the flag</nasa>. The suits and backpacks he and Charles Duke wore weighed about as much as they did. The jump here assumes no spacesuit.",
    },
  },
  method: {
    title: "How it is calculated",
    gravity:
      "Gravity comes from <ratio>NASA's table of planets compared with Earth</ratio>. The values are <notes>for the equator and include the effect of rotation</notes>. For Jupiter, Saturn, Uranus and Neptune, they apply at the height where the pressure is 1 bar.",
    jump: "The 30 cm jump on Earth is an assumption; <height>most adults manage about 20 to 40 cm</height>. Takeoff speed is the same everywhere, so the height is 30 cm divided by gravity relative to Earth. Air resistance is ignored.",
  },
} satisfies typeof zhTW;
