import { SOUND_CAPTIONS } from '../lore/telegram.ts'

/**
 * The film's captions, by frame. Rendered files (Remotion Studio, the trailer) burn them into the
 * picture; on the site they go to the page's own caption bar, which stays readable on a phone.
 */
export const FILM_CAPTIONS: readonly { from: number; frames: number; text: string }[] = [
  { from: 110, frames: 195, text: 'Interstate Forty, opening today, will carry the motorist from Barstow to Oklahoma City… without a single stop!' },
  { from: 315, frames: 140, text: "And the old roads? Why, they'll simply… fade away." },
  { from: 460, frames: 100, text: SOUND_CAPTIONS.applause },
  { from: 670, frames: 190, text: 'WHM, forty point four. Road report… All roads open.' },
]
