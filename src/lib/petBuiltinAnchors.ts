import type { PetAnchor, PetPose } from "./petsApi";

/** The app's checked head positions for the built-in pets (mirrors pet_art.dart). */
export const BUILTIN_ANCHORS: Record<string, Partial<Record<PetPose, PetAnchor>>> = {
    puppy: {
        baby: {"x": 0.5, "eyes": 0.39, "span": 0.28, "hx": 0.49, "top": 0.2, "hat": 0.46, "tilt": -7},
        kid: {"x": 0.51, "eyes": 0.28, "span": 0.265, "hx": 0.5, "top": 0.14, "hat": 0.44, "tilt": -4},
        big: {"x": 0.49, "eyes": 0.25, "span": 0.22, "hx": 0.49, "top": 0.135, "hat": 0.39, "tilt": 0},
        hero: {"x": 0.44, "eyes": 0.27, "span": 0.23, "hx": 0.45, "top": 0.15, "hat": 0.41, "tilt": -10},
        eating: {"x": 0.49, "eyes": 0.38, "span": 0.265, "hx": 0.5, "top": 0.24, "hat": 0.46, "tilt": -4},
    },
    panda: {
        baby: {"x": 0.51, "eyes": 0.385, "span": 0.27, "hx": 0.52, "top": 0.235, "hat": 0.36, "tilt": 6},
        kid: {"x": 0.505, "eyes": 0.3, "span": 0.27, "hx": 0.5, "top": 0.17, "hat": 0.4, "tilt": 3},
        big: {"x": 0.49, "eyes": 0.25, "span": 0.24, "hx": 0.5, "top": 0.155, "hat": 0.36, "tilt": 1},
        hero: {"x": 0.47, "eyes": 0.31, "span": 0.22, "hx": 0.47, "top": 0.22, "hat": 0.34, "tilt": 5},
        eating: {"x": 0.51, "eyes": 0.32, "span": 0.3, "hx": 0.52, "top": 0.19, "hat": 0.44, "tilt": 2},
    },
    dragon: {
        baby: {"x": 0.475, "eyes": 0.355, "span": 0.27, "hx": 0.475, "top": 0.24, "hat": 0.36, "tilt": 2},
        kid: {"x": 0.47, "eyes": 0.275, "span": 0.225, "hx": 0.47, "top": 0.185, "hat": 0.32, "tilt": 0},
        big: {"x": 0.4, "eyes": 0.25, "span": 0.19, "hx": 0.41, "top": 0.175, "hat": 0.28, "tilt": 0},
        hero: {"x": 0.49, "eyes": 0.29, "span": 0.235, "hx": 0.48, "top": 0.21, "hat": 0.34, "tilt": 1},
        eating: {"x": 0.47, "eyes": 0.305, "span": 0.285, "hx": 0.47, "top": 0.215, "hat": 0.38, "tilt": 2},
    },
    unicorn: {
        baby: {"x": 0.455, "eyes": 0.425, "span": 0.23, "hx": 0.45, "top": 0.25, "hat": 0.396, "tilt": 0, "sx": 0.616},
        kid: {"x": 0.435, "eyes": 0.355, "span": 0.17, "hx": 0.44, "top": 0.2, "hat": 0.33, "tilt": 3, "sx": 0.579},
        big: {"x": 0.355, "eyes": 0.21, "span": 0.115, "hx": 0.36, "top": 0.145, "hat": 0.242, "tilt": 0, "sx": 0.462},
        hero: {"x": 0.44, "eyes": 0.305, "span": 0.175, "hx": 0.45, "top": 0.215, "hat": 0.308, "tilt": 3, "sx": 0.579},
        eating: {"x": 0.4, "eyes": 0.37, "span": 0.22, "hx": 0.44, "top": 0.24, "hat": 0.352, "tilt": 2, "sx": 0.588},
    },
};

/** Built-in pets whose horns are drawn over headwear. */
export const HORNED = new Set(["unicorn", "dragon"]);
