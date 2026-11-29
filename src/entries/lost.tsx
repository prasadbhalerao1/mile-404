import { mount } from '../app/mount.tsx'
import { LostApp } from '../lost/LostApp.tsx'
import { readArrivalRoute } from '../routing/arrival.ts'

const arrival = readArrivalRoute(window.location.pathname)

// Fill the plain layer first so the road is readable even if the experience never loads.
const routeSlot = document.getElementById('arrival-route')
if (routeSlot) routeSlot.textContent = arrival.display

mount(<LostApp arrival={arrival} />)
