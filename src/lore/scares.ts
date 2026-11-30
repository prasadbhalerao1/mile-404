import { frequencyFor } from './transmission.ts'

// Copy for the 404's scares and easter eggs. The visitor's path is matched against these keys only;
// it is never rendered from here.

export const SCARE_WARNING = 'Contains sudden scares, loud sounds and brief flashes.'

export const SCARE_CAPTIONS = {
  headlights: '[Someone is standing in the road.]',
  blackout: '[Every light in town goes out. Breathing, very close.]',
  face: '[A face, pressed to the glass. No eyes, no mouth.]',
  faceReduced: '[A pale face at the diner window, pressed to the glass. Then it is gone.]',
  roof: '[Something lands on the roof of the car.]',
  radio: '[Every car radio in the lot, at once, at full volume.]',
  knock: '[A knock on the driver’s window.]',
} as const

/** While the tab is hidden, the town keeps talking. */
export const HIDDEN_TITLES = ['Come back.', 'We kept your room.', 'Hollow Mile · Pop. 1,215', 'You left the engine running.'] as const

/** For anyone who opens the developer tools. */
export const CONSOLE_TELEGRAM = [
  'WESTERN UNION · HOLLOW MILE · 17 NOV 1961',
  'GUEST EXPECTED ON THE OLD ROAD STOP',
  'ROOM IS READY STOP',
  'DO NOT LET THEM CHECK THE MAP STOP',
  "YOU WEREN'T SUPPOSED TO BE HERE STOP",
] as const

/**
 * Words some visitors type into the address bar on purpose. If the broken path contains one, the
 * town answers once, as a caption, a minute in.
 */
export const PATH_ANSWERS: readonly (readonly [key: string, answer: string])[] = [
  ['help', 'June (on the payphone line): Nobody here needs help, dear. Not any more.'],
  ['june', 'June (very close): You remembered my name. Most of them don’t.'],
  ['exit', 'The announcer (far off): There is no exit on this mile. Please return to your vehicle.'],
  ['home', 'June: You are home. Look at the sign.'],
  ['1961', '[A radio somewhere plays the 17 November 1961 broadcast, twelve seconds of it, then stops.]'],
  ['room', 'The announcer: Room 404 is made up. The guest is expected.'],
  ['admin', 'June: There’s no one in charge here, dear. There hasn’t been for years.'],
  ['leave', 'June: Everybody says that, the first night.'],
]

export function pathAnswer(path: string): string | null {
  const lower = path.toLowerCase()
  return PATH_ANSWERS.find(([key]) => lower.includes(key))?.[1] ?? null
}

/** The billboard ahead of the 404's lot, by how many broken roads this browser has found. */
export function BILLBOARD(road: string, visits: number): string[] {
  // The third line is the road's own frequency: where the car radio will find June.
  const dial = `ON YOUR DIAL · ${frequencyFor(road).toFixed(1)}`
  if (visits >= 4) return ['WELCOME BACK', `${visits} ROADS AND COUNTING`, dial]
  if (visits === 3) return ['WE KEPT YOUR SPACE', road.toUpperCase(), dial]
  return ['YOU MISSED THE TURN', road.toUpperCase(), dial]
}

/** Spray paint on the ruined town: on the road where the camera reads it, and on the walls. */
export const ROAD_GRAFFITI = {
  big: '404',
  crossroads: 'NOT FOUND',
  roadIn: 'TURN BACK',
  motel: "YOU WEREN'T SUPPOSED TO BE HERE",
  north: 'NO WAY OUT',
  tower: '17:17',
} as const

export const WALL_GRAFFITI = ['404', 'NOT HERE', 'IT KNOWS', 'STAY', 'HELP', '404', 'DONT LOOK BACK', 'WE SEE YOU', '404', 'CLOSED 1961'] as const
