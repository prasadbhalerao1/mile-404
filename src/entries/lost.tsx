import { mount } from '../app/mount.tsx'
import { LostApp } from '../lost/LostApp.tsx'
import { readArrivalRoute } from '../routing/arrival.ts'
import { signFontsReady } from '../styles/fonts.ts'

const arrival = readArrivalRoute(window.location.pathname)

// Fill the plain layer first so the road is readable even if the experience never loads.
const routeSlot = document.getElementById('arrival-route')
if (routeSlot) routeSlot.textContent = arrival.display

// Signs in the town are painted with these faces, so wait for them before the world draws.
void signFontsReady().finally(() => mount(<LostApp arrival={arrival} />))
