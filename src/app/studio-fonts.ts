/**
 * The studio's faces, asked for early.
 *
 * The root layout declares them for every page without preloading, because the front page uses none
 * of them: on a slow phone those seven files (165 KB) held its first paint back by half a second.
 * A page that does use them imports this file, and Next preloads the same files there.
 */
import { Geist, Geist_Mono, Fraunces, IBM_Plex_Mono } from "next/font/google";

export const ui = Geist({ subsets: ["latin"] });
export const code = Geist_Mono({ subsets: ["latin"] });
export const story = Fraunces({ subsets: ["latin"], style: ["normal", "italic"] });
export const label = IBM_Plex_Mono({ subsets: ["latin"], weight: ["400", "500", "600"] });
