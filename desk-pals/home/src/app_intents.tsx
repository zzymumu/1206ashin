import { AppIntentManager, AppIntentProtocol, Widget } from 'scripting'
import { react } from './replies'
import type { Person, Spot } from './replies'

export const PocketTap = AppIntentManager.register({
  name: 'PocketTap',
  protocol: AppIntentProtocol.AppIntent,
  perform: async ({ id, spot }: { id: Person, spot: Spot }) => {
    react(id, spot)
    // Let the app group finish persisting the new value before requesting a snapshot.
    await new Promise<void>(resolve => setTimeout(() => resolve(), 200))
    Widget.reloadAll()
  }
})
