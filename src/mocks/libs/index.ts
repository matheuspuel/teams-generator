import { mock } from 'bun:test'

/** Spies used by the fakes of the native modules, see `src/mocks/setup.ts` */
export const nativeMocks = {
  share: mock(async (_: { title: string; message: string }) => ({
    action: 'sharedAction',
  })),
  shareAsync: mock(
    async (
      _uri: string,
      _options: { dialogTitle: string; mimeType?: string },
    ): Promise<void> => {},
  ),
  getDocumentAsync: mock(
    async (
      _options: unknown,
    ): Promise<{
      canceled: boolean
      assets: Array<{ uri: string }> | null
    }> => ({ canceled: true, assets: null }),
  ),
  openURL: mock(async (_url: string) => true),
  getInitialURL: mock(async (): Promise<string | null> => null),
  urlListeners: new Set<(event: { url: string }) => void>(),
  preventAutoHideAsync: mock(async () => true),
  hideAsync: mock(async () => {}),
}
