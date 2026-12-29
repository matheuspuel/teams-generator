# Teams Generator

[![badge](https://PlayBadges.pavi2410.me/badge/downloads?id=dev.matheuspuel.sorteiotimes&pretty)](https://play.google.com/store/apps/details?id=dev.matheuspuel.sorteiotimes)

Distribution of players to each team in a balanced way, considering the number of players, the preferred position of each player and the skill level.

<a href='https://play.google.com/store/apps/details?id=dev.matheuspuel.sorteiotimes'><img alt='Get it on Google Play' src='https://play.google.com/intl/en_us/badges/images/generic/en_badge_web_generic.png' height="70" width="180"/></a>

<img src="https://github.com/matheuspuel/sorteio-times/assets/41768371/25ed5a66-515f-4b4a-8f90-68b7b7b7039e" width=20%>
<img src="https://github.com/matheuspuel/teams-generator/assets/41768371/222c77b2-37ba-483c-a25f-7ea30244149e" width=20%>
<img src="https://github.com/matheuspuel/teams-generator/assets/41768371/acc77fd7-b531-401e-9234-d17e6a81c105" width=20%>
<img src="https://github.com/matheuspuel/teams-generator/assets/41768371/e0ee9907-bf8c-46e6-a771-0a3ed546799c" width=20%>

### Built with

- [React Native](https://reactnative.dev/)
- [TypeScript](https://www.typescriptlang.org/)
- [Effect](https://www.effect.website/)

### Development

[Bun](https://bun.sh/) is used as package manager, script runner and test runner.

```sh
bun install
bun run start # Start the development server
bun run android # Build and run the app on Android
bun run ios # Build and run the app on iOS
bun run web # Open the app on the browser
```

#### Tests

```sh
bun run check # Type check and unit tests
bun run test:coverage # Unit tests with coverage
bun run test:e2e # End-to-end tests, using the web version of the app
```

The end-to-end tests need a browser, that can be installed with `bunx playwright install chromium`.

### CI

[`ci.yml`](.github/workflows/ci.yml) tests every pull request and every push to `main`. After the tests pass, a pull request is published to the preview app, on Android and iOS. Closing the pull request deletes its updates.

#### Release

A tag builds the app for Android and iOS on [Expo's servers](https://docs.expo.dev/build/introduction/) and sends it to the testers.

1. Raise `version` in `package.json` and merge that to `main`. Expo raises the build numbers itself.
2. Tag that commit with the same version:

   ```sh
   git switch main && git pull
   ```

   ```sh
   git tag v2.0.0 && git push origin v2.0.0
   ```

3. [`release.yml`](.github/workflows/release.yml) waits until the commit has passed CI, then starts the builds. It ends there: its log links to the builds on expo.dev, where you see whether they reached the stores.
4. Try the app from Google Play's internal testing and from TestFlight, then release it to everyone in the Play Console and in App Store Connect.

If the job of a platform or its build on expo.dev fails, run that job again.

#### Open a pull request on a phone

One app, *Teams Generator (preview)*, opens every pull request, beside the real app.

1. Open the *Build Permalink* in the pull request's Expo comment and install that build, unless you have it already. A new build takes a while to finish.
2. Scan the QR code in the same comment.

The app is built again only when the native code changes, such as after adding a native package. Otherwise only the JavaScript is published. The app opens only pull requests with the same native code as the installed build.

#### Setup

Needed only once.

1. Create a token in [Expo's settings](https://expo.dev/settings/access-tokens) and add it to the repository's Actions secrets as `EXPO_TOKEN`.
2. Register the iPhones that will open previews. New ones need a new build.

   ```sh
   bunx eas-cli@latest device:create
   ```

3. Make the first preview builds by hand, choosing all platforms, because Expo asks before it creates the signing keys.

   ```sh
   bun run build:pr-preview
   ```

4. Check that Expo has the keys to submit to the stores: a [Google service account key](https://expo.fyi/creating-google-service-account) for Android and an App Store Connect API key for iOS, both in the `production` profile.

   ```sh
   bunx eas-cli@latest credentials
   ```
