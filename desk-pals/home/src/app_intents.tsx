import { AppIntentManager, AppIntentProtocol, Widget } from 'scripting'
import { react } from './replies'
import type { Person, Spot, Tap } from './replies'

export const PocketTap = AppIntentManager.register({
  name: 'PocketTap',
  protocol: AppIntentProtocol.AppIntent,
  perform: async ({ id, spot, expiresAt, after }: { id: Person, spot: Tap, expiresAt?: number, after?: Spot }) => {
    const target = after && expiresAt && Date.now() >= expiresAt ? after : spot
    react(id, target, expiresAt)
    // Let the app group finish persisting the new value before requesting a snapshot.
    await new Promise<void>(resolve => setTimeout(() => resolve(), 200))
    Widget.reloadAll()
  }
})
